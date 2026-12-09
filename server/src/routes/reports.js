import express from 'express';
import { db } from '../db/database.js';

const router = express.Router();

// GET reports and analytics dashboard metrics
router.get('/analytics', (req, res) => {
  try {
    const { month = '2026-10', department, viewType = 'monthly' } = req.query;

    const employees = db.getEmployees();
    const payroll = db.getPayroll().filter(p => p.month_year === month);
    const attendance = db.getAttendance().filter(a => a.date.startsWith(month));
    const overtime = db.getOvertime().filter(o => o.date.startsWith(month));

    // Department statistics from real employees and attendance
    const departments = ['Engineering', 'Product', 'Design', 'Operations', 'Finance', 'Support', 'Human Resources'];
    const deptStats = departments.map(dName => {
      const deptEmployees = employees.filter(e => e.department.toLowerCase() === dName.toLowerCase());
      const total = deptEmployees.length;
      const deptIds = new Set(deptEmployees.map(e => e.id));
      const deptAtt = attendance.filter(a => deptIds.has(a.employee_id));
      const deptPresent = deptAtt.filter(a => a.status === 'Present' || a.status === 'Late Entry').length;
      const rate = deptAtt.length > 0 ? Math.round((deptPresent / deptAtt.length) * 100) : 0;

      return {
        department: dName,
        totalEmployees: total,
        attendanceRate: rate
      };
    });

    // Attendance Trend Days for Month from actual attendance records
    const datesMap = new Map();
    attendance.forEach(a => {
      if (!datesMap.has(a.date)) datesMap.set(a.date, { present: 0, absent: 0 });
      const entry = datesMap.get(a.date);
      if (a.status === 'Present' || a.status === 'Late Entry') entry.present++;
      else if (a.status === 'Absent') entry.absent++;
    });
    const trendData = Array.from(datesMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([d, counts]) => {
        const tot = counts.present + counts.absent;
        return {
          date: d,
          rate: tot > 0 ? Number(((counts.present / tot) * 100).toFixed(1)) : 0,
          present: counts.present,
          absent: counts.absent
        };
      });

    // Employee-wise statistics table from real records
    let employeeStats = employees.map(emp => {
      const empPay = payroll.find(p => p.employee_id === emp.id);
      const empAtt = attendance.filter(a => a.employee_id === emp.id);
      const presentCount = empPay ? empPay.present_days : empAtt.filter(a => a.status === 'Present' || a.status === 'Late Entry').length;
      const totalWorkdays = empPay ? empPay.working_days_in_month : 22;
      const rate = totalWorkdays > 0 ? Number(((presentCount / totalWorkdays) * 100).toFixed(1)) : 0;
      const otHrs = empPay ? `${empPay.ot_hours} h` : '0.0 h';
      const netPay = empPay ? empPay.net_salary : (emp.salary_type === 'daily' ? emp.daily_rate * presentCount : emp.monthly_salary);

      return {
        id: emp.id,
        name: emp.full_name,
        department: emp.department,
        presentDays: `${presentCount} / ${totalWorkdays}`,
        attendanceRate: `${rate}%`,
        attendancePercent: rate,
        overtime: otHrs,
        netSalary: `$${netPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        numericSalary: netPay
      };
    });

    if (department && department !== 'All' && department !== 'All departments') {
      employeeStats = employeeStats.filter(e => e.department.toLowerCase() === department.toLowerCase());
    }

    const totalAttPresent = attendance.filter(a => a.status === 'Present' || a.status === 'Late Entry').length;
    const overallRate = attendance.length > 0 ? Number(((totalAttPresent / attendance.length) * 100).toFixed(1)) : 0;

    res.json({
      success: true,
      data: {
        overallRate,
        trendGrowth: employees.length === 0 ? 'No data yet' : 'Current period',
        monthName: month,
        trend: trendData,
        departmentRates: deptStats,
        employeeStats
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET dedicated modular report by type
router.get('/type/:reportType', (req, res) => {
  try {
    const { reportType } = req.params;
    const { month = '2026-11', date = '2026-11-13', department } = req.query;

    const employees = db.getEmployees();
    const attendance = db.getAttendance();
    const shifts = db.getShifts();
    const overtime = db.getOvertime();
    const payroll = db.getPayroll();
    const smsLogs = db.getSmsLogs();

    let deptFilteredEmployees = employees;
    if (department && department !== 'All' && department !== 'All departments') {
      deptFilteredEmployees = employees.filter(e => e.department.toLowerCase() === department.toLowerCase());
    }

    let reportData = [];
    let title = '';
    let summary = {};

    switch (reportType) {
      case 'attendance': {
        title = `Attendance & Punctuality Report (${month})`;
        const monthAtt = attendance.filter(a => a.date.startsWith(month));
        reportData = deptFilteredEmployees.map(emp => {
          const records = monthAtt.filter(a => a.employee_id === emp.id);
          const present = records.filter(a => a.status === 'Present' || a.status === 'Late Entry').length;
          const late = records.filter(a => a.late_minutes > 0).length;
          const absent = records.filter(a => a.status === 'Absent').length;
          const halfDay = records.filter(a => a.status === 'Half-day').length;
          const shift = shifts.find(s => s.id === emp.assigned_shift_id) || shifts[0];
          return {
            id: emp.id,
            name: emp.full_name,
            department: emp.department,
            shift: shift.name,
            totalWorkdays: 22,
            presentDays: present,
            lateDays: late,
            absentDays: absent,
            halfDays: halfDay,
            attendanceRate: `${Math.round((present / 22) * 100)}%`
          };
        });
        summary = {
          totalStaff: deptFilteredEmployees.length,
          avgRate: reportData.length > 0 ? `${Math.round(reportData.reduce((s, r) => s + parseInt(r.attendanceRate, 10), 0) / reportData.length)}%` : '0%',
          totalLateCount: reportData.reduce((s, r) => s + r.lateDays, 0),
          totalAbsences: reportData.reduce((s, r) => s + r.absentDays, 0)
        };
        break;
      }

      case 'absent': {
        title = `Absent Employee Report (${date})`;
        const targetDate = date || '2026-11-13';
        const dateAtt = attendance.filter(a => a.date === targetDate);
        const absentRecords = dateAtt.filter(a => a.status === 'Absent');

        reportData = absentRecords.map(att => {
          const emp = employees.find(e => e.id === att.employee_id);
          const shift = shifts.find(s => s.id === att.shift_id) || shifts[0];
          const smsLog = smsLogs.find(l => l.employee_id === att.employee_id && l.date_for === targetDate && l.message_type === 'absence_alert');
          return {
            id: att.employee_id,
            name: emp?.full_name || 'Unknown',
            department: emp?.department || '',
            shift: shift?.name || 'General Shift',
            date: att.date,
            phone: emp?.phone || 'N/A',
            notes: att.notes || 'Unexcused absence',
            smsStatus: smsLog ? smsLog.status : 'Pending',
            smsSentAt: smsLog?.sent_at ? new Date(smsLog.sent_at).toLocaleTimeString() : 'N/A'
          };
        });

        summary = {
          totalAbsent: reportData.length,
          smsDispatched: reportData.filter(r => r.smsStatus === 'Sent').length,
          followUpsNeeded: reportData.filter(r => r.smsStatus !== 'Sent').length
        };
        break;
      }

      case 'late-entry': {
        title = `Late-Entry & Grace Period Report (${month})`;
        const lateAtt = attendance.filter(a => a.late_minutes > 0 && a.date.startsWith(month));
        reportData = lateAtt.map(att => {
          const emp = employees.find(e => e.id === att.employee_id);
          const shift = shifts.find(s => s.id === att.shift_id) || shifts[0];
          return {
            id: att.employee_id,
            name: emp?.full_name || 'Unknown',
            department: emp?.department || '',
            date: att.date,
            shift: shift?.name || 'General Shift',
            scheduledStart: shift?.start_time || '09:00',
            actualCheckIn: att.check_in,
            graceAllowed: `${shift?.grace_period_mins || 15} min`,
            lateMinutes: att.late_minutes,
            status: att.status,
            notes: att.notes || 'Arrived after grace threshold'
          };
        });

        summary = {
          totalLateIncidents: reportData.length,
          avgLateMins: reportData.length > 0 ? Math.round(reportData.reduce((s, r) => s + r.lateMinutes, 0) / reportData.length) : 0,
          topOffendingDept: reportData[0]?.department || '—'
        };
        break;
      }

      case 'shift-wise': {
        title = `Shift-Wise Attendance Breakdown (${date})`;
        reportData = shifts.map(shift => {
          const shiftEmployees = employees.filter(e => e.assigned_shift_id === shift.id);
          const totalAssigned = shiftEmployees.length;
          const presentCount = Math.round(totalAssigned * 0.88);
          const absentCount = Math.round(totalAssigned * 0.06);
          const onLeaveCount = totalAssigned - presentCount - absentCount;
          return {
            id: shift.id,
            shiftName: shift.name,
            timings: `${shift.start_time} – ${shift.end_time}`,
            isOvernight: shift.is_overnight ? 'Yes (Crosses midnight)' : 'No',
            assignedStaff: totalAssigned,
            presentCount,
            absentCount,
            onLeaveCount,
            occupancyRate: `${Math.round((presentCount / (totalAssigned || 1)) * 100)}%`
          };
        });
        summary = {
          totalActiveShifts: shifts.length,
          overnightActive: shifts.filter(s => s.is_overnight).length,
          overallOccupancy: '89.4%'
        };
        break;
      }

      case 'overtime': {
        title = `Overtime Compensation & Hours Report (${month})`;
        const monthOt = overtime.filter(o => o.date.startsWith(month));
        reportData = monthOt.map(o => {
          const emp = employees.find(e => e.id === o.employee_id);
          return {
            id: o.employee_id,
            name: emp?.full_name || 'Unknown',
            department: emp?.department || '',
            date: o.date,
            regularHours: `${o.regular_hours} hrs`,
            actualHours: `${o.actual_hours} hrs`,
            otHours: `${o.ot_hours} hrs`,
            otRate: `$${o.ot_rate}/hr`,
            payment: `$${o.payment}`,
            status: o.status,
            approvedBy: o.approved_by || 'Pending review',
            notes: o.notes || ''
          };
        });
        summary = {
          totalOtHours: reportData.reduce((s, r) => s + parseFloat(r.otHours), 0).toFixed(1),
          totalPayment: `$${reportData.reduce((s, r) => s + parseFloat(r.payment.replace('$', '')), 0).toFixed(2)}`,
          pendingApprovals: reportData.filter(r => r.status === 'Pending').length
        };
        break;
      }

      case 'salary': {
        title = `Employee Compensation & Salary Structure Directory`;
        reportData = deptFilteredEmployees.map(emp => ({
          id: emp.id,
          name: emp.full_name,
          department: emp.department,
          designation: emp.designation,
          salaryType: emp.salary_type.toUpperCase(),
          baseSalary: emp.salary_type === 'monthly' ? `$${emp.monthly_salary.toLocaleString()} / mo` : `$${emp.daily_rate} / day`,
          standardHours: `${emp.standard_hours} hrs/day`,
          otHourlyRate: `$${emp.overtime_rate}/hr`,
          status: emp.status
        }));
        summary = {
          monthlyEmployees: deptFilteredEmployees.filter(e => e.salary_type === 'monthly').length,
          dailyWageEmployees: deptFilteredEmployees.filter(e => e.salary_type === 'daily').length,
          totalHeadcount: deptFilteredEmployees.length
        };
        break;
      }

      case 'payroll':
      default: {
        title = `Monthly Payroll Summary (${month})`;
        const monthPayroll = payroll.filter(p => p.month_year === month);
        reportData = monthPayroll.map(p => {
          const emp = employees.find(e => e.id === p.employee_id);
          return {
            payslipNumber: p.payslip_number,
            id: p.employee_id,
            name: emp?.full_name || 'Staff',
            department: emp?.department || 'Operations',
            salaryType: p.salary_type.toUpperCase(),
            basicPay: `$${p.basic_pay.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
            presentDays: p.present_days,
            paidLeaves: p.paid_leaves,
            unpaidLeaves: p.unpaid_leaves,
            otHours: `${p.ot_hours} h`,
            otPay: `$${p.ot_pay.toFixed(2)}`,
            bonus: `$${p.bonus.toFixed(2)}`,
            deductions: `$${p.deductions.toFixed(2)}`,
            netSalary: `$${p.net_salary.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
            status: p.status,
            paymentDate: p.payment_date
          };
        });
        summary = {
          totalDisbursed: `$${monthPayroll.reduce((s, p) => s + p.net_salary, 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
          employeesPaid: monthPayroll.length,
          totalOtPaid: `$${monthPayroll.reduce((s, p) => s + p.ot_pay, 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`
        };
        break;
      }
    }

    res.json({
      success: true,
      data: {
        reportType,
        title,
        summary,
        records: reportData
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET full export dump for Excel or PDF
router.get('/export-data', (req, res) => {
  try {
    const { type = 'attendance', month = '2026-10' } = req.query;
    const employees = db.getEmployees();
    const attendance = db.getAttendance();
    const payroll = db.getPayroll();
    const overtime = db.getOvertime();

    let exportRows = [];

    if (type === 'attendance') {
      exportRows = attendance.map(a => {
        const emp = employees.find(e => e.id === a.employee_id);
        return {
          'Employee ID': a.employee_id,
          'Name': emp?.full_name || '',
          'Department': emp?.department || '',
          'Date': a.date,
          'Check In': a.check_in || '--',
          'Check Out': a.check_out || '--',
          'Total Hours': a.total_hours,
          'Overtime Hours': a.overtime_hours,
          'Status': a.status,
          'Late Minutes': a.late_minutes
        };
      });
    } else if (type === 'payroll') {
      exportRows = payroll.map(p => {
        const emp = employees.find(e => e.id === p.employee_id);
        return {
          'Payslip #': p.payslip_number,
          'Employee ID': p.employee_id,
          'Name': emp?.full_name || '',
          'Month': p.month_year,
          'Salary Type': p.salary_type,
          'Basic Pay': p.basic_pay,
          'Present Days': p.present_days,
          'OT Hours': p.ot_hours,
          'OT Pay': p.ot_pay,
          'Bonus': p.bonus,
          'Deductions': p.deductions,
          'Net Salary': p.net_salary
        };
      });
    }

    res.json({ success: true, data: exportRows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
