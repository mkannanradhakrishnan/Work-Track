import { loadDatabase, db } from './src/db/database.js';
import {
  parseTimeToMinutes,
  formatMinutesToTime,
  calculateAttendanceMetrics,
  recordAttendanceEntry
} from './src/services/attendanceEngine.js';
import { generateMonthlyPayroll } from './src/services/payrollEngine.js';
import { sendSmsNotification, triggerAbsentSms, triggerShiftPunchReminder } from './src/services/smsService.js';

console.log('--- STARTING WORKTRACK SYSTEM INTEGRATION TESTS ---');

// 1. Test Database Loading
const database = loadDatabase();
console.log(`[DB Check] Loaded ${database.employees.length} employees, ${database.shifts.length} shifts, ${database.attendance.length} attendance rows.`);
if (!database.employees || database.employees.length === 0) {
  throw new Error(`Expected employees in database, got ${database.employees?.length}`);
}
console.log(`✓ Test 1 Passed: Database initialized with ${database.employees.length} employees.`);

// 2. Test Time Parsing & Formatting
const mins9am = parseTimeToMinutes('09:00 AM');
const mins6pm = parseTimeToMinutes('06:00 PM');
if (mins9am !== 540 || mins6pm !== 1080) {
  throw new Error(`Time parsing failed: 9am=${mins9am}, 6pm=${mins6pm}`);
}
const formattedTime = formatMinutesToTime(562); // 09:22 AM
if (formattedTime !== '09:22 AM') {
  throw new Error(`Time format failed: got ${formattedTime}`);
}
console.log('✓ Test 2 Passed: Time conversion and formatting accurate.');

// 3. Test Attendance & Late Entry Engine (with 15 min grace period)
const generalShift = db.getShiftById('shift-2'); // 09:00 - 18:00
// 09:10 AM is within 15 min grace (starts 09:00)
const onTimeResult = calculateAttendanceMetrics({
  checkIn: '09:10 AM',
  checkOut: '06:00 PM',
  shift: generalShift
});
if (onTimeResult.lateMinutes !== 0 || onTimeResult.status !== 'Present') {
  throw new Error(`Expected on-time within grace, got lateMinutes=${onTimeResult.lateMinutes}`);
}

// 09:22 AM is 22 mins late (> 15 min grace)
const lateResult = calculateAttendanceMetrics({
  checkIn: '09:22 AM',
  checkOut: '06:00 PM',
  shift: generalShift
});
if (lateResult.lateMinutes !== 22) {
  throw new Error(`Expected 22 min late, got ${lateResult.lateMinutes}`);
}
console.log('✓ Test 3 Passed: Grace period and late entry engine accurate.');

// 4. Test Overnight Shift Calculation (10 PM to 6 AM = 8 hours across midnight)
const nightShift = db.getShiftById('shift-4'); // 22:00 - 06:00
const nightResult = calculateAttendanceMetrics({
  checkIn: '10:00 PM',
  checkOut: '06:00 AM',
  shift: nightShift
});
if (nightResult.totalHours !== 8.0) {
  throw new Error(`Expected 8.0 hours for overnight shift, got ${nightResult.totalHours}`);
}
console.log('✓ Test 4 Passed: Overnight shift across midnight correctly calculated.');

// 5. Test Overtime Calculation
const otResult = calculateAttendanceMetrics({
  checkIn: '09:00 AM',
  checkOut: '08:00 PM', // 11 hours - 1h break = 10 hours => 2 hours OT
  shift: generalShift
});
if (otResult.overtimeHours !== 2.0 || otResult.regularHours !== 8.0) {
  throw new Error(`Expected 2.0 OT hours, got ${otResult.overtimeHours}`);
}
console.log('✓ Test 5 Passed: Overtime auto-calculation verified.');

// 6. Test SMS Notification & Duplicate Prevention
const testEmpId = database.employees[0].id;
const testDate = `2028-01-${Date.now().toString().slice(-6)}`;
const sms1 = await triggerAbsentSms(testEmpId, testDate, 'Evening Shift');
console.log(`[SMS Test 1] Result: success=${sms1.success}, status=${sms1.status}`);
if (!sms1.success) {
  throw new Error(`Failed to send initial absence SMS: ${sms1.error}`);
}

// Try sending duplicate absence SMS for same employee and date
const sms2 = await triggerAbsentSms(testEmpId, testDate, 'Evening Shift');
console.log(`[SMS Test 2 - Duplicate Attempt] Result: duplicate=${sms2.duplicate}`);
if (!sms2.duplicate) {
  throw new Error('Duplicate prevention failed: duplicate absence SMS was not blocked!');
}
console.log('✓ Test 6 Passed: Absence SMS dispatch and duplicate prevention working perfectly.');

// 7. Test Payroll Generation Formula
// Net Salary = Basic Salary + OT Payment + Bonuses - Deductions
// Daily Wage: Salary Per Day × Paid Working Days
// Monthly Salary: Basic Pay - Absence Deductions + OT + Bonus - Deductions
const payrollRecords = generateMonthlyPayroll('2026-10');
console.log(`[Payroll Test] Generated ${payrollRecords.length} payroll records.`);
if (payrollRecords.length !== database.employees.length) {
  throw new Error(`Expected ${database.employees.length} payroll records, got ${payrollRecords.length}`);
}

const sampleMonthly = payrollRecords.find(p => p.salary_type === 'monthly');
const sampleDaily = payrollRecords.find(p => p.salary_type === 'daily');

console.log(`Monthly Employee ${sampleMonthly.employee_id}: Net=${sampleMonthly.net_salary}, Basic=${sampleMonthly.basic_pay}, OT=${sampleMonthly.ot_pay}`);
console.log(`Daily Wage Employee ${sampleDaily.employee_id}: Net=${sampleDaily.net_salary}, PerDay=${sampleDaily.per_day_rate}, Present=${sampleDaily.present_days}`);

const expectedMonthlyNet = sampleMonthly.basic_pay + sampleMonthly.ot_pay + sampleMonthly.bonus - sampleMonthly.deductions;
if (Math.abs(sampleMonthly.net_salary - expectedMonthlyNet) > 0.05) {
  throw new Error(`Payroll net salary mismatch for monthly employee: got ${sampleMonthly.net_salary}, expected ${expectedMonthlyNet}`);
}
console.log('✓ Test 7 Passed: Payroll engine and salary calculation formula verified.');

// 8. Test Shift Punch Reminder & Duplicate Prevention
const reminderDate = `2028-02-${Date.now().toString().slice(-6)}`;
const shiftReminder1 = await triggerShiftPunchReminder({
  employeeId: testEmpId,
  shiftId: 'shift-2',
  reminderType: 'check_in',
  dateFor: reminderDate
});
console.log(`[Shift Reminder Test 1] Result: success=${shiftReminder1.success}, status=${shiftReminder1.status}`);
if (!shiftReminder1.success) {
  throw new Error(`Failed to dispatch shift punch reminder: ${shiftReminder1.error}`);
}

const shiftReminder2 = await triggerShiftPunchReminder({
  employeeId: testEmpId,
  shiftId: 'shift-2',
  reminderType: 'check_in',
  dateFor: reminderDate
});
console.log(`[Shift Reminder Test 2 - Duplicate Attempt] Result: duplicate=${shiftReminder2.duplicate}`);
if (!shiftReminder2.duplicate) {
  throw new Error('Duplicate prevention failed: duplicate shift punch reminder was not blocked!');
}
console.log('✓ Test 8 Passed: Shift punch reminder and duplicate suppression engine verified.');

console.log('=======================================================');
console.log('ALL WORKTRACK SYSTEM INTEGRATION TESTS PASSED (8/8)!');
console.log('=======================================================');
