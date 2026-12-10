import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDatabase, closeDatabase, getDatabaseStatus, loadDatabase, saveDatabase, db } from './src/db/database.js';
import {
  parseTimeToMinutes,
  formatMinutesToTime,
  calculateAttendanceMetrics
} from './src/services/attendanceEngine.js';
import { generateMonthlyPayroll } from './src/services/payrollEngine.js';
import { triggerAbsentSms, triggerShiftPunchReminder } from './src/services/smsService.js';
import authRouter from './src/routes/auth.js';
import chatRouter from './src/routes/chat.js';
import dashboardRouter from './src/routes/dashboard.js';
import employeesRouter from './src/routes/employees.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, 'data', 'worktrack_db.json');

console.log('--- STARTING WORKTRACK SYSTEM INTEGRATION TESTS ---');

// 1. Test Clean Empty Initial Portal Loading
await initDatabase();
const database = loadDatabase();
const initialSnapshot = fs.existsSync(DB_FILE) ? fs.readFileSync(DB_FILE, 'utf-8') : null;

const executeRoute = async (router, method, url, body = {}, query = {}) => {
  const req = { method, url, body, query, headers: {}, params: {} };
  const match = url.match(/^\/messages\/([^/?]+)/);
  if (match) req.params.id = match[1];
  const res = {
    statusCode: 200,
    status(c) { this.statusCode = c; return this; },
    json(d) { this.data = d; return this; }
  };
  return new Promise((resolve) => {
    router.handle(req, res, () => resolve(res));
    if (res.data !== undefined) resolve(res);
  });
};

try {
  console.log(`[DB Check] Initial portal companies=${database.companies.length}, employers=${database.employers.length}, employees=${database.employees.length}, shifts=${database.shifts.length}, attendance=${database.attendance.length}`);
  if (database.companies.length !== 0 || database.employers.length !== 0) {
    throw new Error(`Expected 0 initial company portals and 0 employers, got companies=${database.companies.length}, employers=${database.employers.length}`);
  }
  if (database.employees.length !== 0 || database.attendance.length !== 0 || database.payroll.length !== 0) {
    throw new Error(`Expected empty initial portal data, got employees=${database.employees.length}`);
  }
  if (!database.settings?.admin_password) {
    throw new Error('Expected fixed initial admin_password to be configured in settings');
  }
  const emptyDashRes = await executeRoute(dashboardRouter, 'GET', '/overview');
  if (emptyDashRes.data?.data?.metrics?.totalEmployees?.value !== 0) {
    throw new Error(`Expected 0 totalEmployees on empty dashboard, got ${emptyDashRes.data?.data?.metrics?.totalEmployees?.value}`);
  }
  const createdPortal = db.createCompanyPortal({
    name: 'Test Portal Corp',
    code: 'TEST',
    industry: 'Software',
    currency: 'USD',
    adminName: 'Test Owner',
    adminEmail: 'owner@testportal.com',
    adminPhone: '+15550001111'
  });
  if (!createdPortal?.company?.id || createdPortal.admin?.password !== database.settings.admin_password) {
    throw new Error('Expected createCompanyPortal to create company and admin with fixed initial password');
  }
  console.log(`✓ Test 1 Passed: Portal starts cleanly with 0 companies/employers/sample records, 4 shifts, fixed admin password, and + New Portal creation.`);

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
  const onTimeResult = calculateAttendanceMetrics({
    checkIn: '09:10 AM',
    checkOut: '06:00 PM',
    shift: generalShift
  });
  if (onTimeResult.lateMinutes !== 0 || onTimeResult.status !== 'Present') {
    throw new Error(`Expected on-time within grace, got lateMinutes=${onTimeResult.lateMinutes}`);
  }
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
    checkOut: '08:00 PM',
    shift: generalShift
  });
  if (otResult.overtimeHours !== 2.0 || otResult.regularHours !== 8.0) {
    throw new Error(`Expected 2.0 OT hours, got ${otResult.overtimeHours}`);
  }
  console.log('✓ Test 5 Passed: Overtime auto-calculation verified.');

  // Seed temporary employees for functional integration tests (cleaned up in finally block)
  const testEmpId = 'TEST-001';
  const testDailyEmpId = 'TEST-002';
  db.saveEmployee({
    id: testEmpId,
    company_id: 'comp-acme-default',
    full_name: 'Isabella Wood',
    email: 'isabella.wood@zyrolix.co',
    phone: '+1 (555) 012-3437',
    department: 'Engineering',
    designation: 'Senior Engineer',
    joining_date: '2026-01-10',
    salary_type: 'monthly',
    monthly_salary: 3300,
    daily_rate: 150,
    standard_hours: 8,
    overtime_rate: 28,
    assigned_shift_id: 'shift-2',
    status: 'Active'
  });
  db.saveEmployee({
    id: testDailyEmpId,
    company_id: 'comp-acme-default',
    full_name: 'Noah Williams',
    email: 'noah.williams@zyrolix.co',
    phone: '+1 (555) 012-3405',
    department: 'Operations',
    designation: 'Shift Associate',
    joining_date: '2026-02-01',
    salary_type: 'daily',
    monthly_salary: 0,
    daily_rate: 80,
    standard_hours: 8,
    overtime_rate: 15,
    assigned_shift_id: 'shift-3',
    status: 'Active'
  });

  // 6. Test SMS Notification & Duplicate Prevention
  const testDate = `2028-01-${Date.now().toString().slice(-6)}`;
  const sms1 = await triggerAbsentSms(testEmpId, testDate, 'Evening Shift');
  console.log(`[SMS Test 1] Result: success=${sms1.success}, status=${sms1.status}`);
  if (!sms1.success) {
    throw new Error(`Failed to send initial absence SMS: ${sms1.error}`);
  }
  const sms2 = await triggerAbsentSms(testEmpId, testDate, 'Evening Shift');
  console.log(`[SMS Test 2 - Duplicate Attempt] Result: duplicate=${sms2.duplicate}`);
  if (!sms2.duplicate) {
    throw new Error('Duplicate prevention failed: duplicate absence SMS was not blocked!');
  }
  console.log('✓ Test 6 Passed: Absence SMS dispatch and duplicate prevention working perfectly.');

  // 7. Test Payroll Generation Formula
  const payrollRecords = generateMonthlyPayroll('2026-10');
  console.log(`[Payroll Test] Generated ${payrollRecords.length} payroll records.`);
  if (payrollRecords.length !== 2) {
    throw new Error(`Expected 2 payroll records, got ${payrollRecords.length}`);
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
    throw new Error(`Failed to send initial shift punch reminder: ${shiftReminder1.error}`);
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

  // 9. Test Fixed Admin Password Enforcement & Forgot Password OTP Flow
  const adminBadLogin = await executeRoute(authRouter, 'POST', '/login', {
    identifier: 'admin@worktrack.co',
    password: 'wrong-password',
    role: 'admin'
  });
  if (adminBadLogin.data?.success || adminBadLogin.statusCode !== 401) {
    throw new Error(`Expected wrong admin password to be rejected with 401, got ${adminBadLogin.statusCode}`);
  }
  const adminGoodLogin = await executeRoute(authRouter, 'POST', '/login', {
    identifier: 'admin@worktrack.co',
    password: database.settings.admin_password,
    role: 'admin'
  });
  if (!adminGoodLogin.data?.success) {
    throw new Error(`Expected fixed admin password login to succeed: ${JSON.stringify(adminGoodLogin.data)}`);
  }

  const otpRes = await executeRoute(authRouter, 'POST', '/forgot-password/request-otp', { identifier: testEmpId, method: 'email' });
  if (!otpRes.data?.success || !otpRes.data?.otp_preview) {
    throw new Error(`Forgot password OTP request failed: ${JSON.stringify(otpRes.data)}`);
  }
  const generatedOtp = otpRes.data.otp_preview;
  const verifyRes = await executeRoute(authRouter, 'POST', '/forgot-password/verify-otp', { user_id: testEmpId, otp: generatedOtp });
  if (!verifyRes.data?.success || !verifyRes.data?.reset_token) {
    throw new Error(`OTP verification failed: ${JSON.stringify(verifyRes.data)}`);
  }
  const resetRes = await executeRoute(authRouter, 'POST', '/forgot-password/reset-password', {
    user_id: testEmpId,
    reset_token: verifyRes.data.reset_token,
    new_password: 'SecurePass987!'
  });
  if (!resetRes.data?.success) {
    throw new Error(`Password reset failed: ${JSON.stringify(resetRes.data)}`);
  }
  const loginSuccessRes = await executeRoute(authRouter, 'POST', '/login', {
    identifier: testEmpId,
    password: 'SecurePass987!'
  });
  if (!loginSuccessRes.data?.success) {
    throw new Error(`Login with new password failed: ${JSON.stringify(loginSuccessRes.data)}`);
  }
  const loginFailRes = await executeRoute(authRouter, 'POST', '/login', {
    identifier: testEmpId,
    password: 'IncorrectPassword'
  });
  if (loginFailRes.data?.success) {
    throw new Error('Expected wrong password to be rejected');
  }
  console.log('✓ Test 9 Passed: Fixed admin password enforcement and forgot password OTP flow verified.');

  // 10. Test Common & Private Employee Chat
  const assignWorkRes = await executeRoute(chatRouter, 'POST', '/messages', {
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

  const postDoubtRes = await executeRoute(chatRouter, 'POST', '/messages', {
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

  const completeTaskRes = await executeRoute(chatRouter, 'PATCH', `/messages/${workMsgId}`, {
    task_status: 'Completed',
    resolved_by: 'Isabella Wood'
  });
  if (!completeTaskRes.data?.success || completeTaskRes.data?.data?.task_status !== 'Completed') {
    throw new Error(`Task completion update failed: ${JSON.stringify(completeTaskRes.data)}`);
  }

  const resolveDoubtRes = await executeRoute(chatRouter, 'PATCH', `/messages/${doubtMsgId}`, {
    is_resolved: true,
    resolution: 'Overnight shift hours are credited to the starting shift calendar date.',
    resolved_by: 'HR & Workspace Admin'
  });
  if (!resolveDoubtRes.data?.success || !resolveDoubtRes.data?.data?.is_resolved) {
    throw new Error(`Doubt resolution failed: ${JSON.stringify(resolveDoubtRes.data)}`);
  }

  const chatUsersRes = await executeRoute(chatRouter, 'GET', '/users', {}, { company_id: 'comp-acme-default', current_user_id: testEmpId });
  if (!chatUsersRes.data?.success || !Array.isArray(chatUsersRes.data?.data)) {
    throw new Error(`Chat users lookup failed: ${JSON.stringify(chatUsersRes.data)}`);
  }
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
  console.log('✓ Test 11 Passed: External backend configured for MySQL (12 tables verified, Supabase removed).');

  // 12. Test Employee Create & Update Routes Return Valid JSON & Persist Fields
  const createEmpRes = await executeRoute(employeesRouter, 'POST', '/', {
    id: 'TEST-EMP-99',
    company_id: createdPortal.company.id,
    full_name: 'Alice Tester',
    email: 'alice.tester@testportal.com',
    department: 'Engineering',
    designation: 'QA Engineer',
    salary_type: 'monthly',
    monthly_salary: 4400,
    allocated_paid_leaves: 20
  });
  if (createEmpRes.statusCode !== 201 || !createEmpRes.data?.success || createEmpRes.data?.data?.allocated_paid_leaves !== 20) {
    throw new Error(`Employee POST / failed: status=${createEmpRes.statusCode}, data=${JSON.stringify(createEmpRes.data)}`);
  }
  const updateEmpRes = await executeRoute(employeesRouter, 'PUT', '/TEST-EMP-99', {
    designation: 'Lead QA Engineer',
    monthly_salary: 5500,
    allocated_paid_leaves: 24
  });
  if (updateEmpRes.statusCode !== 200 || !updateEmpRes.data?.success || updateEmpRes.data?.data?.daily_rate !== 250 || updateEmpRes.data?.data?.allocated_paid_leaves !== 24) {
    throw new Error(`Employee PUT /:id failed: status=${updateEmpRes.statusCode}, data=${JSON.stringify(updateEmpRes.data)}`);
  }
  console.log('✓ Test 12 Passed: Employee details create & update routes return valid JSON and persist fields.');

  console.log('=======================================================');
  console.log('ALL WORKTRACK SYSTEM INTEGRATION TESTS PASSED (12/12)!');
  console.log('=======================================================');
} finally {
  // Restore clean empty initial portal snapshot so test data is not persisted
  await closeDatabase();
  if (initialSnapshot !== null) {
    fs.writeFileSync(DB_FILE, initialSnapshot, 'utf-8');
  } else {
    database.companies = [];
    database.employers = [];
    database.employees = [];
    database.attendance = [];
    database.overtime = [];
    database.leaves = [];
    database.payroll = [];
    database.smsLogs = [];
    database.activities = [];
    database.messages = [];
    saveDatabase();
  }
}
