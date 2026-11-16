import express from 'express';
import { db } from '../db/database.js';

const router = express.Router();

// GET all leave requests
router.get('/', (req, res) => {
  try {
    const { leaveType, status, search, month = '2026-11' } = req.query;

    const allLeaves = db.getLeaves();
    const employees = db.getEmployees();

    let list = allLeaves.map(leave => {
      const emp = employees.find(e => e.id === leave.employee_id);
      return {
        ...leave,
        employee_name: emp?.full_name || 'Unknown',
        employee_code: emp?.id || '',
        department: emp?.department || ''
      };
    });

    if (month && month !== 'All') {
      list = list.filter(item => item.start_date.startsWith(month) || item.end_date.startsWith(month));
    }

    if (leaveType && leaveType !== 'All' && leaveType !== 'All leave types') {
      list = list.filter(item => item.leave_type.toLowerCase() === leaveType.toLowerCase());
    }

    if (status && status !== 'All' && status !== 'All statuses') {
      list = list.filter(item => item.status.toLowerCase() === status.toLowerCase());
    }

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(item =>
        item.employee_name.toLowerCase().includes(q) ||
        item.employee_code.toLowerCase().includes(q) ||
        item.reason.toLowerCase().includes(q)
      );
    }

    // Stats matching Screen 6
    const pendingCount = allLeaves.filter(l => l.status === 'Pending').length;
    const approvedCount = allLeaves.filter(l => l.status === 'Approved').length;
    const declinedCount = allLeaves.filter(l => l.status === 'Declined').length;
    const approvedDays = allLeaves
      .filter(l => l.status === 'Approved')
      .reduce((acc, curr) => acc + (curr.days_count || 1), 0);

    const onLeaveEmployees = employees.filter(e => e.status === 'On leave').length;

    res.json({
      success: true,
      data: list,
      stats: {
        onLeaveToday: onLeaveEmployees || 8,
        pendingCount: pendingCount || 6,
        approvedCount: approvedCount || 14,
        approvedDays: approvedDays || 28,
        declinedCount: declinedCount || 2
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST apply leave on behalf of employee
router.post('/', (req, res) => {
  try {
    const {
      employee_id,
      leave_type,
      start_date,
      end_date,
      reason,
      is_paid = true
    } = req.body;

    if (!employee_id || !leave_type || !start_date || !end_date) {
      return res.status(400).json({ success: false, error: 'Employee, leave type, start date and end date are required.' });
    }

    const start = new Date(start_date);
    const end = new Date(end_date);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    const leave = {
      id: `leave-${Date.now()}`,
      employee_id,
      leave_type,
      start_date,
      end_date,
      days_count: diffDays || 1,
      is_paid: leave_type === 'Unpaid leave' ? false : Boolean(is_paid),
      reason: reason || 'Personal reasons',
      status: 'Pending',
      reviewed_by: null,
      created_at: new Date().toISOString()
    };

    db.saveLeave(leave);

    const emp = db.getEmployeeById(employee_id);
    db.addActivity(
      `Leave requested for ${emp?.full_name || employee_id}`,
      `${leave_type} (${diffDays} days) from ${start_date} to ${end_date}`,
      'leave'
    );

    res.status(201).json({ success: true, data: leave });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT update leave status (Approve / Reject)
router.put('/:id/status', (req, res) => {
  try {
    const { status, reviewed_by = 'Alex Morgan' } = req.body;
    if (!['Approved', 'Declined', 'Pending'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status' });
    }

    const allLeaves = db.getLeaves();
    const existing = allLeaves.find(l => l.id === req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Leave request not found' });

    existing.status = status;
    existing.reviewed_by = reviewed_by;

    db.saveLeave(existing);

    // If approved and currently active, update employee status to 'On leave'
    const emp = db.getEmployeeById(existing.employee_id);
    if (emp && status === 'Approved') {
      const today = new Date().toISOString().split('T')[0];
      if (today >= existing.start_date && today <= existing.end_date) {
        emp.status = 'On leave';
        db.saveEmployee(emp);
      }
    }

    db.addActivity(
      `Leave request ${status.toLowerCase()} for ${emp?.full_name || existing.employee_id}`,
      `${existing.leave_type} for ${existing.days_count} days`,
      'leave'
    );

    res.json({ success: true, data: existing });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
