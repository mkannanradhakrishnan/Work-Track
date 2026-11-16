import { db } from '../db/database.js';

/**
 * Calculates payroll for all or individual employees for a given month 'YYYY-MM'
 */
export function generateMonthlyPayroll(monthYear, options = {}) {
  const employees = db.getEmployees();
  const allAttendance = db.getAttendance();
  const allOvertime = db.getOvertime();
  const allLeaves = db.getLeaves();
  const settings = db.getSettings();

  const workingDaysInMonth = options.workingDays || 22;
  const targetEmployees = options.employeeId
    ? employees.filter(e => e.id === options.employeeId)
    : employees;

  const generatedRecords = [];

  for (const emp of targetEmployees) {
    // 1. Gather Attendance for this month
    const empAttendance = allAttendance.filter(a => {
      return a.employee_id === emp.id && a.date.startsWith(monthYear);
    });

    const presentDays = empAttendance.filter(a => a.status === 'Present' || a.status === 'Late Entry').length;
    const halfDays = empAttendance.filter(a => a.status === 'Half-day').length;
    const effectivePresent = presentDays + (halfDays * 0.5);

    // 2. Gather Leaves for this month
    const empLeaves = allLeaves.filter(l => {
      return l.employee_id === emp.id &&
        l.status === 'Approved' &&
        l.start_date.startsWith(monthYear);
    });

    const paidLeaves = empLeaves.filter(l => l.is_paid).reduce((sum, l) => sum + (l.days_count || 1), 0);
    const unpaidLeaves = empLeaves.filter(l => !l.is_paid).reduce((sum, l) => sum + (l.days_count || 1), 0);

    // 3. Gather Approved Overtime
    const approvedOtRecords = allOvertime.filter(o => {
      return o.employee_id === emp.id &&
        o.date.startsWith(monthYear) &&
        o.status === 'Approved';
    });

    const otHours = approvedOtRecords.reduce((sum, o) => sum + (Number(o.ot_hours) || 0), 0);
    const otRate = emp.overtime_rate || (emp.salary_type === 'daily'
      ? Number(((emp.daily_rate / 8) * (settings.default_ot_multiplier || 1.5)).toFixed(2))
      : Number(((emp.monthly_salary / workingDaysInMonth / 8) * (settings.default_ot_multiplier || 1.5)).toFixed(2)));
    const otPay = Number((otHours * otRate).toFixed(2));

    // 4. Calculate Basic & Deductions
    let basicPay = 0;
    let deductions = 0;
    let bonus = options.bonuses?.[emp.id] || 0;
    let customDeductions = options.deductions?.[emp.id] || 0;

    let perDayRate = emp.daily_rate;
    if (emp.salary_type === 'daily') {
      perDayRate = emp.daily_rate;
      basicPay = Number((perDayRate * (effectivePresent + paidLeaves)).toFixed(2));
      deductions = Number((customDeductions).toFixed(2));
    } else {
      // Monthly Salary
      basicPay = Number(emp.monthly_salary.toFixed(2));
      perDayRate = Number((basicPay / workingDaysInMonth).toFixed(2));

      // Calculate unpaid absence deduction
      const recordedAbsences = empAttendance.filter(a => a.status === 'Absent').length;
      const totalUnpaidDays = unpaidLeaves + recordedAbsences + (halfDays * 0.5);
      const absenceDeduction = Number((totalUnpaidDays * perDayRate).toFixed(2));

      deductions = Number((absenceDeduction + customDeductions).toFixed(2));
    }

    // Net Salary formula: Net = Basic + OT Payment + Bonus - Deductions
    const netSalary = Number(Math.max(0, basicPay + otPay + bonus - deductions).toFixed(2));

    const payrollRecord = {
      id: `pay-${emp.id}-${monthYear}`,
      month_year: monthYear,
      employee_id: emp.id,
      salary_type: emp.salary_type,
      basic_pay: basicPay,
      per_day_rate: perDayRate,
      working_days_in_month: workingDaysInMonth,
      present_days: Math.round(effectivePresent),
      paid_leaves: paidLeaves,
      unpaid_leaves: unpaidLeaves,
      ot_hours: Number(otHours.toFixed(1)),
      ot_pay: otPay,
      bonus,
      deductions,
      net_salary: netSalary,
      status: 'Processed',
      payment_date: `${monthYear}-28`,
      payslip_number: `PAY-${monthYear.replace('-', '')}-${emp.id.replace('WT-', '')}`,
      created_at: new Date().toISOString()
    };

    db.savePayroll(payrollRecord);
    generatedRecords.push(payrollRecord);
  }

  const totalPayroll = generatedRecords.reduce((sum, r) => sum + r.net_salary, 0);
  db.addActivity(
    `Payroll generated for ${monthYear}`,
    `${generatedRecords.length} employees processed totaling $${totalPayroll.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
    'payroll'
  );

  return generatedRecords;
}
