import fs from 'fs';
import { initDatabase, closeDatabase, getDatabaseStatus, loadDatabase, db } from './src/db/database.js';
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
await initDatabase();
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

// 9. Test Forgot Password OTP & Authentication Flow
import authRouter from './src/routes/auth.js';

const executeRoute = async (method, path, body) => {
  const req = { method, url: path, body };
  const res = {
    statusCode: 200,
    status(c) { this.statusCode = c; return this; },
    json(d) { this.data = d; return this; }
  };
  // Route matching through express router
  return new Promise((resolve) => {
    authRouter.handle(req, res, () => {
      resolve(res);
    });
    // If json was called synchronously
    if (res.data !== undefined) resolve(res);
  });
};

// 9A: Request OTP via email
const otpRes = await executeRoute('POST', '/forgot-password/request-otp', { identifier: testEmpId, method: 'email' });
if (!otpRes.data?.success || !otpRes.data?.otp_preview) {
  throw new Error(`Forgot password OTP request failed: ${JSON.stringify(otpRes.data)}`);
}
const generatedOtp = otpRes.data.otp_preview;
console.log(`[Forgot Password] OTP requested for ${testEmpId}: code=${generatedOtp}, channel=${otpRes.data.method}`);

// 9B: Verify OTP
const verifyRes = await executeRoute('POST', '/forgot-password/verify-otp', { user_id: testEmpId, otp: generatedOtp });
if (!verifyRes.data?.success || !verifyRes.data?.reset_token) {
  throw new Error(`OTP verification failed: ${JSON.stringify(verifyRes.data)}`);
}
const resetToken = verifyRes.data.reset_token;
console.log(`[Forgot Password] OTP verified successfully. Reset token=${resetToken}`);

// 9C: Reset Password
const resetRes = await executeRoute('POST', '/forgot-password/reset-password', {
  user_id: testEmpId,
  reset_token: resetToken,
  new_password: 'SecurePass987!'
});
if (!resetRes.data?.success) {
  throw new Error(`Password reset failed: ${JSON.stringify(resetRes.data)}`);
}
console.log(`[Forgot Password] Password updated successfully for ${testEmpId}`);

// 9D: Verify Login with New Password
const loginSuccessRes = await executeRoute('POST', '/login', {
  identifier: testEmpId,
  password: 'SecurePass987!'
});
if (!loginSuccessRes.data?.success) {
  throw new Error(`Login with new password failed: ${JSON.stringify(loginSuccessRes.data)}`);
}

// 9E: Verify Login with Wrong Password is Rejected
const loginFailRes = await executeRoute('POST', '/login', {
  identifier: testEmpId,
  password: 'IncorrectPassword'
});
if (loginFailRes.data?.success) {
  throw new Error('Expected wrong password to be rejected');
}
console.log(`[Forgot Password] Login with wrong password correctly rejected: status=${loginFailRes.statusCode}`);
console.log('✓ Test 9 Passed: Forgot password OTP flow, password reset, and credential enforcement verified.');

// 10. Test Common & Private Employee Chat for Work Assignment & Doubt Clarification
import chatRouter from './src/routes/chat.js';

const executeChatRoute = async (method, path, body, query = {}) => {
  const req = { method, url: path, body, query, params: {} };
  // Extract path params if any (e.g. /messages/:id)
  const match = path.match(/^\/messages\/([^/?]+)/);
  if (match) {
    req.params.id = match[1];
  }
  const res = {
    statusCode: 200,
    status(c) { this.statusCode = c; return this; },
    json(d) { this.data = d; return this; }
  };
  return new Promise((resolve) => {
    chatRouter.handle(req, res, () => {
      resolve(res);
    });
    if (res.data !== undefined) resolve(res);
  });
};

// 10A: Common Chat - Assign Work
const assignWorkRes = await executeChatRoute('POST', '/messages', {
  type: 'common',
  category: 'work_assignment',
  sender_id: 'admin-01',
  sender_name: 'HR & Workspace Admin',
  sender_role: 'admin',
  content: 'Please audit the weekend shift roster and ensure coverage for morning shift.',
  task_title: 'Weekend Shift Roster Audit',
  priority: 'Urgent',
  assigned_to: testEmpId,
  assigned_to_name: 'Isabella Wood',
  company_id: 'comp-acme-default'
});

if (!assignWorkRes.data?.success || !assignWorkRes.data?.data?.id) {
  throw new Error(`Common chat work assignment failed: ${JSON.stringify(assignWorkRes.data)}`);
}
const workMsgId = assignWorkRes.data.data.id;
console.log(`[Chat Test] Common room work assignment created: id=${workMsgId}, title="${assignWorkRes.data.data.task_title}"`);

// 10B: Private 1-on-1 Chat - Post Doubt
const postDoubtRes = await executeChatRoute('POST', '/messages', {
  type: 'private',
  category: 'doubt',
  sender_id: testEmpId,
  sender_name: 'Isabella Wood',
  sender_role: 'employee',
  receiver_id: 'admin-01',
  receiver_name: 'HR & Workspace Admin',
  content: 'Do night shift hours past midnight count towards next-day overtime?',
  doubt_topic: 'Midnight Cross-Shift Overtime Calculation',
  company_id: 'comp-acme-default'
});

if (!postDoubtRes.data?.success || !postDoubtRes.data?.data?.id) {
  throw new Error(`Private chat doubt posting failed: ${JSON.stringify(postDoubtRes.data)}`);
}
const doubtMsgId = postDoubtRes.data.data.id;
console.log(`[Chat Test] Private doubt posted: id=${doubtMsgId}, topic="${postDoubtRes.data.data.doubt_topic}"`);

// 10C: Update Work Assignment Status to Completed
const completeTaskRes = await executeChatRoute('PATCH', `/messages/${workMsgId}`, {
  task_status: 'Completed',
  resolved_by: 'Isabella Wood'
});

if (!completeTaskRes.data?.success || completeTaskRes.data?.data?.task_status !== 'Completed') {
  throw new Error(`Task completion update failed: ${JSON.stringify(completeTaskRes.data)}`);
}
console.log(`[Chat Test] Work assignment completed: task_status=${completeTaskRes.data.data.task_status}`);

// 10D: Clarify / Resolve Doubt
const resolveDoubtRes = await executeChatRoute('PATCH', `/messages/${doubtMsgId}`, {
  is_resolved: true,
  resolution: 'Overnight shift hours are credited to the starting shift calendar date.',
  resolved_by: 'HR & Workspace Admin'
});

if (!resolveDoubtRes.data?.success || !resolveDoubtRes.data?.data?.is_resolved) {
  throw new Error(`Doubt resolution failed: ${JSON.stringify(resolveDoubtRes.data)}`);
}
console.log(`[Chat Test] Doubt marked clarified: resolution="${resolveDoubtRes.data.data.resolution}"`);

// 10E: Fetch Chat Users
const chatUsersRes = await executeChatRoute('GET', '/users', {}, { company_id: 'comp-acme-default', current_user_id: testEmpId });
if (!chatUsersRes.data?.success || !Array.isArray(chatUsersRes.data?.data)) {
  throw new Error(`Chat users lookup failed: ${JSON.stringify(chatUsersRes.data)}`);
}
console.log(`[Chat Test] Retrieved ${chatUsersRes.data.data.length} chat colleagues for ${testEmpId}.`);
console.log('✓ Test 10 Passed: Common and private chat with work assignments, doubts, status updates, and colleagues directory verified.');

// 11. Test MySQL Schema, Status & Zero Supabase Dependencies
if (!fs.existsSync(db.schemaPath)) {
  throw new Error(`Missing MySQL schema file at ${db.schemaPath}`);
}
const schemaSql = fs.readFileSync(db.schemaPath, 'utf8');
const requiredTables = [
  'companies',
  'company_settings',
  'employers',
  'shifts',
  'employees',
  'attendance',
  'overtime_records',
  'leave_requests',
  'payroll_records',
  'sms_logs',
  'activities',
  'chat_messages'
];
for (const tbl of requiredTables) {
  if (!schemaSql.includes(`CREATE TABLE IF NOT EXISTS ${tbl}`)) {
    throw new Error(`MySQL schema missing table definition for ${tbl}`);
  }
}
const serverPkg = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
if (serverPkg.dependencies?.['@supabase/supabase-js']) {
  throw new Error('Unexpected @supabase/supabase-js dependency found in server/package.json');
}
if (!serverPkg.dependencies?.mysql2) {
  throw new Error('Missing mysql2 dependency in server/package.json');
}
const dbStat = getDatabaseStatus();
console.log(`[MySQL Config Check] engine=${dbStat.engine}, host=${dbStat.host}:${dbStat.port}, db=${dbStat.database}, schemaTables=${requiredTables.length}`);
await closeDatabase();
console.log('✓ Test 11 Passed: External backend configured for MySQL (12 tables verified, Supabase removed).');

console.log('=======================================================');
console.log('ALL WORKTRACK SYSTEM INTEGRATION TESTS PASSED (11/11)!');
console.log('=======================================================');
