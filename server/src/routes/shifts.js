import express from 'express';
import { db } from '../db/database.js';
import { triggerShiftPunchReminder } from '../services/smsService.js';

const router = express.Router();

// GET all shifts with assigned employee count and today's punch status
router.get('/', (req, res) => {
  try {
    const shifts = db.getShifts();
    const employees = db.getEmployees();
    const today = new Date().toISOString().split('T')[0];
    const todayAttendance = db.getAttendance().filter(a => a.date === today);
    const smsLogs = db.getSmsLogs().filter(l => l.date_for === today && l.message_type?.includes('reminder'));

    const shiftsWithStats = shifts.map(s => {
      const assigned = employees.filter(e => e.assigned_shift_id === s.id);
      const assignedIds = new Set(assigned.map(e => e.id));

      const punchedInEmployees = todayAttendance.filter(a => assignedIds.has(a.employee_id) && !!a.check_in);
      const punchedInCount = punchedInEmployees.length;
      const unpunchedCount = Math.max(0, assigned.length - punchedInCount);
      const remindersSentCount = smsLogs.filter(l => assignedIds.has(l.employee_id) && l.status === 'Sent').length;

      return {
        ...s,
        assignedCount: assigned.length,
        punchedInCount,
        unpunchedCount,
        remindersSentCount,
        assignedEmployees: assigned.map(e => {
          const att = todayAttendance.find(a => a.employee_id === e.id);
          const reminded = smsLogs.some(l => l.employee_id === e.id && l.status === 'Sent');
          return {
            id: e.id,
            name: e.full_name,
            phone: e.phone,
            department: e.department,
            isCheckedIn: !!att?.check_in,
            checkInTime: att?.check_in || null,
            isReminded: reminded
          };
        })
      };
    });

    res.json({ success: true, data: shiftsWithStats, today });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET real-time shift reminder status
router.get('/reminders/status', (req, res) => {
  try {
    const shifts = db.getShifts();
    const employees = db.getEmployees();
    const today = new Date().toISOString().split('T')[0];
    const todayAttendance = db.getAttendance().filter(a => a.date === today);
    const smsLogs = db.getSmsLogs().filter(l => l.date_for === today && l.message_type?.includes('reminder'));

    let totalScheduled = employees.length;
    let totalPunchedIn = 0;
    let totalReminded = 0;

    const shiftBreakdowns = shifts.map(s => {
      const assigned = employees.filter(e => e.assigned_shift_id === s.id);
      const assignedIds = new Set(assigned.map(e => e.id));
      const punchedIn = todayAttendance.filter(a => assignedIds.has(a.employee_id) && !!a.check_in).length;
      const reminded = smsLogs.filter(l => assignedIds.has(l.employee_id) && l.status === 'Sent').length;

      totalPunchedIn += punchedIn;
      totalReminded += reminded;

      return {
        shiftId: s.id,
        shiftName: s.name,
        startTime: s.start_time,
        endTime: s.end_time,
        totalAssigned: assigned.length,
        punchedIn,
        unpunched: Math.max(0, assigned.length - punchedIn),
        remindersDispatched: reminded
      };
    });

    res.json({
      success: true,
      today,
      totalScheduled,
      totalPunchedIn,
      totalUnpunched: Math.max(0, totalScheduled - totalPunchedIn),
      totalRemindersDispatched: totalReminded,
      shifts: shiftBreakdowns
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST dispatch shift punch reminders to scheduled employees
router.post('/notify-reminders', async (req, res) => {
  try {
    const { shift_id, reminder_type = 'check_in', date } = req.body;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const employees = db.getEmployees();
    const targetEmployees = (shift_id && shift_id !== 'all')
      ? employees.filter(e => e.assigned_shift_id === shift_id)
      : employees;

    if (targetEmployees.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No employees found for the selected shift.'
      });
    }

    const todayAttendance = db.getAttendance().filter(a => a.date === targetDate);

    let sentCount = 0;
    let skippedPunched = 0;
    let duplicateCount = 0;
    const details = [];

    for (const emp of targetEmployees) {
      // If employee is on leave, skip
      if (emp.status === 'On leave') {
        details.push({ employeeId: emp.id, name: emp.full_name, status: 'Skipped (On Leave)' });
        continue;
      }

      const att = todayAttendance.find(a => a.employee_id === emp.id);

      // Check-in reminder: skip if already punched in
      if (reminder_type === 'check_in' && att?.check_in) {
        skippedPunched++;
        details.push({
          employeeId: emp.id,
          name: emp.full_name,
          status: 'Already Checked In',
          checkIn: att.check_in
        });
        continue;
      }

      // Check-out reminder: skip if haven't checked in or already checked out
      if (reminder_type === 'check_out') {
        if (!att?.check_in) {
          details.push({ employeeId: emp.id, name: emp.full_name, status: 'Skipped (Never Checked In)' });
          continue;
        }
        if (att?.check_out) {
          skippedPunched++;
          details.push({ employeeId: emp.id, name: emp.full_name, status: 'Already Checked Out' });
          continue;
        }
      }

      // Dispatch Reminder
      const reminderResult = await triggerShiftPunchReminder({
        employeeId: emp.id,
        shiftId: emp.assigned_shift_id,
        reminderType: reminder_type,
        dateFor: targetDate
      });

      if (reminderResult.success) {
        sentCount++;
        details.push({
          employeeId: emp.id,
          name: emp.full_name,
          phone: emp.phone,
          status: 'Sent',
          messageId: reminderResult.log?.id
        });
      } else if (reminderResult.duplicate) {
        duplicateCount++;
        details.push({
          employeeId: emp.id,
          name: emp.full_name,
          status: 'Duplicate Prevented (Already Sent Today)'
        });
      } else {
        details.push({
          employeeId: emp.id,
          name: emp.full_name,
          status: 'Failed',
          error: reminderResult.error
        });
      }
    }

    const shiftInfo = (shift_id && shift_id !== 'all')
      ? (db.getShiftById(shift_id)?.name || 'Specified Shift')
      : 'All Active Shifts';

    db.addActivity(
      `Shift Punch Reminders Dispatched: ${shiftInfo}`,
      `Notified: ${sentCount} | Already Punched: ${skippedPunched} | Duplicates Blocked: ${duplicateCount}`,
      'sms'
    );

    res.json({
      success: true,
      message: `Punch reminders processed for ${targetEmployees.length} employee(s): ${sentCount} sent, ${skippedPunched} already punched, ${duplicateCount} duplicates prevented.`,
      targetShift: shiftInfo,
      date: targetDate,
      totalTargeted: targetEmployees.length,
      sentCount,
      skippedAlreadyPunched: skippedPunched,
      duplicateCount,
      details
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST create shift
router.post('/', (req, res) => {
  try {
    const {
      name,
      start_time,
      end_time,
      break_duration_mins = 60,
      working_hours = 8,
      grace_period_mins = 15,
      is_overnight = false,
      weekly_holidays = ['Sat', 'Sun'],
      color = '#3B82F6',
      description = ''
    } = req.body;

    if (!name || !start_time || !end_time) {
      return res.status(400).json({ success: false, error: 'Shift name, start time and end time are required.' });
    }

    const id = `shift-${Date.now()}`;
    const newShift = {
      id,
      name,
      start_time,
      end_time,
      break_duration_mins: Number(break_duration_mins),
      working_hours: Number(working_hours),
      grace_period_mins: Number(grace_period_mins),
      is_overnight: Boolean(is_overnight),
      weekly_holidays,
      color,
      description
    };

    db.saveShift(newShift);
    db.addActivity(`New shift created: ${name}`, `Hours: ${start_time} - ${end_time} (${working_hours}h)`, 'shift');

    res.status(201).json({ success: true, data: newShift });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT update shift
router.put('/:id', (req, res) => {
  try {
    const existing = db.getShiftById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Shift not found' });

    const updated = {
      ...existing,
      ...req.body,
      id: existing.id
    };

    db.saveShift(updated);
    db.addActivity(`Shift updated: ${updated.name}`, `Shift configuration adjusted`, 'shift');

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST reassign employees to a shift
router.post('/:id/assign', (req, res) => {
  try {
    const shift = db.getShiftById(req.params.id);
    if (!shift) return res.status(404).json({ success: false, error: 'Shift not found' });

    const { employee_ids } = req.body;
    if (!employee_ids || !Array.isArray(employee_ids)) {
      return res.status(400).json({ success: false, error: 'employee_ids array is required.' });
    }

    const updatedEmployees = [];
    for (const empId of employee_ids) {
      const emp = db.getEmployeeById(empId);
      if (emp) {
        emp.assigned_shift_id = shift.id;
        db.saveEmployee(emp);
        updatedEmployees.push(emp);
      }
    }

    db.addActivity(
      `Shift reassignment for ${updatedEmployees.length} employees`,
      `Assigned to ${shift.name} (${shift.start_time} - ${shift.end_time})`,
      'shift'
    );

    res.json({
      success: true,
      message: `Assigned ${updatedEmployees.length} employees to ${shift.name}.`,
      data: updatedEmployees
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE shift
router.delete('/:id', (req, res) => {
  try {
    const shift = db.getShiftById(req.params.id);
    if (!shift) return res.status(404).json({ success: false, error: 'Shift not found' });

    // Check if employees are assigned to this shift
    const assigned = db.getEmployees().filter(e => e.assigned_shift_id === req.params.id);
    if (assigned.length > 0) {
      // Reassign to default shift
      const defaultShift = db.getShifts().find(s => s.id !== req.params.id) || db.getShifts()[0];
      if (defaultShift) {
        assigned.forEach(e => {
          e.assigned_shift_id = defaultShift.id;
          db.saveEmployee(e);
        });
      }
    }

    db.deleteShift(req.params.id);
    db.addActivity(`Shift deleted: ${shift.name}`, `Removed shift template`, 'shift');

    res.json({ success: true, message: 'Shift deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
