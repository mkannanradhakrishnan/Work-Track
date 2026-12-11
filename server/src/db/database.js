import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mysql from 'mysql2/promise';
import {
  defaultSettings,
  defaultShifts,
  generateFullEmployeeList,
  defaultAttendance,
  defaultOvertime,
  defaultLeaves,
  defaultPayroll,
  defaultSmsLogs,
  defaultActivities,
  defaultMessages
} from './seedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'worktrack_db.json');
const MYSQL_SCHEMA_FILE = path.join(__dirname, 'mysql_schema.sql');

// MySQL Configuration (supports local, cloud, Railway, Aiven, RDS, etc.)
function getMySqlConfig() {
  const uri = process.env.MYSQL_URL || process.env.DATABASE_URL || process.env.MYSQL_PUBLIC_URL || null;
  const host = process.env.MYSQL_HOST || process.env.MYSQLHOST || '127.0.0.1';
  const port = Number(process.env.MYSQL_PORT || process.env.MYSQLPORT || 3306);
  const user = process.env.MYSQL_USER || process.env.MYSQLUSER || 'root';
  const password = process.env.MYSQL_PASSWORD ?? process.env.MYSQLPASSWORD ?? '';
  const database = process.env.MYSQL_DATABASE || process.env.MYSQLDATABASE || 'worktrack_db';
  const connectionLimit = Number(process.env.MYSQL_CONNECTION_LIMIT || 10);
  const connectTimeout = Number(process.env.MYSQL_CONNECT_TIMEOUT || 15000);

  const sslRequested =
    process.env.MYSQL_SSL === 'true' ||
    process.env.MYSQL_SSL === 'require' ||
    (uri && /ssl(-mode)?=(required|true|verify)/i.test(uri));

  const ssl = sslRequested
    ? { rejectUnauthorized: process.env.MYSQL_SSL_REJECT_UNAUTHORIZED === 'true' }
    : undefined;

  return {
    uri,
    host,
    port,
    user,
    password,
    database,
    connectionLimit,
    connectTimeout,
    ssl
  };
}

let mysqlPool = null;
let dbCache = null;
let pendingWrites = new Set();

const dbStatus = {
  engine: 'initializing', // 'mysql' | 'json-fallback'
  mysqlConnected: false,
  host: getMySqlConfig().host,
  port: getMySqlConfig().port,
  database: getMySqlConfig().database,
  lastSync: null,
  error: null
};

export function getPool() {
  return mysqlPool;
}

export function getDatabaseStatus() {
  return { ...dbStatus };
}

export async function query(sql, params = []) {
  if (!mysqlPool) {
    throw new Error('MySQL pool is not initialized.');
  }
  const [rows] = await mysqlPool.execute(sql, params);
  return rows;
}

function trackWrite(promise) {
  pendingWrites.add(promise);
  promise.finally(() => pendingWrites.delete(promise));
  return promise;
}

function syncToMySql(fn) {
  if (!mysqlPool || !dbStatus.mysqlConnected) return;
  const task = Promise.resolve()
    .then(() => fn(mysqlPool))
    .then(() => {
      dbStatus.lastSync = new Date().toISOString();
      dbStatus.error = null;
    })
    .catch((err) => {
      dbStatus.error = err.message;
      console.error('[MySQL Sync Error]', err.message);
    });
  trackWrite(task);
}

function toNum(val, fallback = 0) {
  if (val === null || val === undefined || val === '') return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function toNullableInt(val) {
  if (val === null || val === undefined || val === '') return null;
  const n = parseInt(val, 10);
  return Number.isFinite(n) ? n : null;
}

function toStr(val, fallback = '') {
  if (val === null || val === undefined) return fallback;
  return String(val);
}

function parseJsonField(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return val;
}

function toJsonString(val, fallback = null) {
  if (val === undefined) return fallback !== null ? JSON.stringify(fallback) : null;
  if (val === null) return null;
  if (typeof val === 'string') return val;
  return JSON.stringify(val);
}

function ensureDataDirectory() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getDefaultEmployers() {
  return [];
}

function getDefaultCompanies() {
  return [];
}

function normalizeDefaultCompanyRecord(comp) {
  if (comp && comp.id === 'comp-acme-default' && (comp.name === 'Acme Technologies' || comp.code === 'ACME')) {
    return {
      ...comp,
      code: 'ZYRO',
      name: 'Zyrolix',
      email: 'zyrolix26@gmail.com',
      address: 'Punjai Puliyampatti , Erode'
    };
  }
  return comp;
}

function loadLocalSeedOrJson() {
  ensureDataDirectory();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        settings: parsed.settings
          ? { ...defaultSettings, ...parsed.settings, admin_password: parsed.settings.admin_password || defaultSettings.admin_password }
          : { ...defaultSettings },
        shifts: parsed.shifts?.length ? parsed.shifts : [...defaultShifts],
        employees: Array.isArray(parsed.employees) ? parsed.employees : [],
        attendance: Array.isArray(parsed.attendance) ? parsed.attendance : [],
        overtime: Array.isArray(parsed.overtime) ? parsed.overtime : [],
        leaves: Array.isArray(parsed.leaves) ? parsed.leaves : [],
        payroll: Array.isArray(parsed.payroll) ? parsed.payroll : [],
        smsLogs: Array.isArray(parsed.smsLogs) ? parsed.smsLogs : [],
        activities: Array.isArray(parsed.activities) ? parsed.activities : [],
        messages: Array.isArray(parsed.messages) ? parsed.messages : [],
        employers: Array.isArray(parsed.employers) ? parsed.employers : [],
        companies: Array.isArray(parsed.companies) ? parsed.companies.map(normalizeDefaultCompanyRecord) : []
      };
    } catch (e) {
      console.error('Failed to parse local data file. Using default seed data.', e);
    }
  }

  return {
    settings: { ...defaultSettings },
    shifts: [...defaultShifts],
    employees: generateFullEmployeeList(),
    attendance: [...defaultAttendance],
    overtime: [...defaultOvertime],
    leaves: [...defaultLeaves],
    payroll: [...defaultPayroll],
    smsLogs: [...defaultSmsLogs],
    activities: [...defaultActivities],
    messages: [...defaultMessages],
    employers: getDefaultEmployers(),
    companies: getDefaultCompanies()
  };
}

// ============================================================================
// MySQL Relational Upsert / Delete Helpers
// ============================================================================

async function upsertCompanyMySql(pool, comp) {
  await pool.execute(
    `INSERT INTO companies (id, code, name, industry, currency, currency_symbol, email, phone, address, country, is_default, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       code = VALUES(code),
       name = VALUES(name),
       industry = VALUES(industry),
       currency = VALUES(currency),
       currency_symbol = VALUES(currency_symbol),
       email = VALUES(email),
       phone = VALUES(phone),
       address = VALUES(address),
       country = VALUES(country),
       is_default = VALUES(is_default)`,
    [
      toStr(comp.id, `comp-${Date.now()}`),
      toStr(comp.code, 'WT'),
      toStr(comp.name, 'Company Portal'),
      toStr(comp.industry, ''),
      toStr(comp.currency, 'USD'),
      toStr(comp.currency_symbol, '$'),
      toStr(comp.email, ''),
      toStr(comp.phone, ''),
      toStr(comp.address, ''),
      toStr(comp.country, 'USA'),
      comp.is_default ? 1 : 0,
      toStr(comp.created_at, new Date().toISOString())
    ]
  );
}

async function upsertSettingsMySql(pool, s) {
  const knownKeys = new Set([
    'id', 'company_name', 'company_email', 'phone_number', 'company_address',
    'working_days', 'holidays', 'standard_hours_per_day', 'timezone',
    'workday_starts_at', 'workday_ends_at', 'late_grace_period_mins',
    'half_day_min_hours', 'allow_manual_attendance', 'currency', 'currency_symbol',
    'payday_type', 'daily_salary_divisor', 'default_ot_multiplier', 'sms_provider',
    'sms_account_sid', 'sms_auth_token', 'sms_from_phone', 'sms_msg91_auth_key',
    'sms_msg91_sender_id', 'sms_msg91_dlt_template_id', 'sms_auto_notify_absent',
    'sms_absent_template', 'sms_auto_notify_shift_reminder',
    'sms_shift_reminder_template', 'sms_shift_checkout_reminder_template',
    'default_paid_leaves_per_year', 'theme_preference', 'auto_attendance',
    'admin_name', 'admin_role_title', 'admin_email', 'admin_phone',
    'admin_department', 'admin_password'
  ]);
  const extraConfig = {};
  for (const [k, v] of Object.entries(s)) {
    if (!knownKeys.has(k) && v !== undefined) extraConfig[k] = v;
  }

  await pool.execute(
    `INSERT INTO company_settings (
       id, company_name, company_email, phone_number, company_address,
       working_days, holidays, standard_hours_per_day, timezone,
       workday_starts_at, workday_ends_at, late_grace_period_mins,
       half_day_min_hours, allow_manual_attendance, currency, currency_symbol,
       payday_type, daily_salary_divisor, default_ot_multiplier, sms_provider,
       sms_account_sid, sms_auth_token, sms_from_phone, sms_msg91_auth_key,
       sms_msg91_sender_id, sms_msg91_dlt_template_id, sms_auto_notify_absent,
       sms_absent_template, sms_auto_notify_shift_reminder,
       sms_shift_reminder_template, sms_shift_checkout_reminder_template,
       default_paid_leaves_per_year, theme_preference, auto_attendance,
       admin_name, admin_role_title, admin_email, admin_phone,
       admin_department, admin_password, extra_config
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       company_name = VALUES(company_name),
       company_email = VALUES(company_email),
       phone_number = VALUES(phone_number),
       company_address = VALUES(company_address),
       working_days = VALUES(working_days),
       holidays = VALUES(holidays),
       standard_hours_per_day = VALUES(standard_hours_per_day),
       timezone = VALUES(timezone),
       workday_starts_at = VALUES(workday_starts_at),
       workday_ends_at = VALUES(workday_ends_at),
       late_grace_period_mins = VALUES(late_grace_period_mins),
       half_day_min_hours = VALUES(half_day_min_hours),
       allow_manual_attendance = VALUES(allow_manual_attendance),
       currency = VALUES(currency),
       currency_symbol = VALUES(currency_symbol),
       payday_type = VALUES(payday_type),
       daily_salary_divisor = VALUES(daily_salary_divisor),
       default_ot_multiplier = VALUES(default_ot_multiplier),
       sms_provider = VALUES(sms_provider),
       sms_account_sid = VALUES(sms_account_sid),
       sms_auth_token = VALUES(sms_auth_token),
       sms_from_phone = VALUES(sms_from_phone),
       sms_msg91_auth_key = VALUES(sms_msg91_auth_key),
       sms_msg91_sender_id = VALUES(sms_msg91_sender_id),
       sms_msg91_dlt_template_id = VALUES(sms_msg91_dlt_template_id),
       sms_auto_notify_absent = VALUES(sms_auto_notify_absent),
       sms_absent_template = VALUES(sms_absent_template),
       sms_auto_notify_shift_reminder = VALUES(sms_auto_notify_shift_reminder),
       sms_shift_reminder_template = VALUES(sms_shift_reminder_template),
       sms_shift_checkout_reminder_template = VALUES(sms_shift_checkout_reminder_template),
       default_paid_leaves_per_year = VALUES(default_paid_leaves_per_year),
       theme_preference = VALUES(theme_preference),
       auto_attendance = VALUES(auto_attendance),
       admin_name = VALUES(admin_name),
       admin_role_title = VALUES(admin_role_title),
       admin_email = VALUES(admin_email),
       admin_phone = VALUES(admin_phone),
       admin_department = VALUES(admin_department),
       admin_password = VALUES(admin_password),
       extra_config = VALUES(extra_config)`,
    [
      toNum(s.id, 1),
      toStr(s.company_name, 'WorkTrack'),
      toStr(s.company_email, 'admin@worktrack.co'),
      toStr(s.phone_number, ''),
      toStr(s.company_address, ''),
      toJsonString(s.working_days, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']),
      toJsonString(s.holidays, []),
      toNum(s.standard_hours_per_day, 8),
      toStr(s.timezone, 'America/New_York'),
      toStr(s.workday_starts_at, '09:00'),
      toStr(s.workday_ends_at, '17:00'),
      toNum(s.late_grace_period_mins, 15),
      toNum(s.half_day_min_hours, 4),
      s.allow_manual_attendance !== false ? 1 : 0,
      toStr(s.currency, 'USD'),
      toStr(s.currency_symbol, '$'),
      toStr(s.payday_type, 'Last working day'),
      toStr(s.daily_salary_divisor, 'Working days in month'),
      toNum(s.default_ot_multiplier, 1.5),
      toStr(s.sms_provider, 'twilio'),
      toStr(s.sms_account_sid, ''),
      toStr(s.sms_auth_token, ''),
      toStr(s.sms_from_phone, ''),
      toStr(s.sms_msg91_auth_key, ''),
      toStr(s.sms_msg91_sender_id, ''),
      toStr(s.sms_msg91_dlt_template_id, ''),
      s.sms_auto_notify_absent !== false ? 1 : 0,
      toStr(s.sms_absent_template, ''),
      s.sms_auto_notify_shift_reminder !== false ? 1 : 0,
      toStr(s.sms_shift_reminder_template, ''),
      toStr(s.sms_shift_checkout_reminder_template, ''),
      toNum(s.default_paid_leaves_per_year, 18),
      toStr(s.theme_preference, 'dark'),
      toJsonString(s.auto_attendance || null),
      s.admin_name ?? null,
      s.admin_role_title ?? null,
      s.admin_email ?? null,
      s.admin_phone ?? null,
      s.admin_department ?? null,
      s.admin_password ?? null,
      toJsonString(extraConfig)
    ]
  );
}

async function upsertEmployerMySql(pool, emp) {
  await pool.execute(
    `INSERT INTO employers (id, company_id, company_name, name, email, phone, title, access_level, permissions, password, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       company_id = VALUES(company_id),
       company_name = VALUES(company_name),
       name = VALUES(name),
       email = VALUES(email),
       phone = VALUES(phone),
       title = VALUES(title),
       access_level = VALUES(access_level),
       permissions = VALUES(permissions),
       password = VALUES(password)`,
    [
      toStr(emp.id, `emp-${Date.now()}`),
      toStr(emp.company_id, ''),
      toStr(emp.company_name, ''),
      toStr(emp.name, 'Workspace Admin'),
      toStr(emp.email, ''),
      toStr(emp.phone, ''),
      toStr(emp.title, 'Workspace Administrator'),
      toStr(emp.access_level, 'Super Admin'),
      toJsonString(emp.permissions, ['all']),
      emp.password ?? null,
      toStr(emp.created_at, new Date().toISOString())
    ]
  );
}

async function upsertShiftMySql(pool, shift) {
  await pool.execute(
    `INSERT INTO shifts (id, name, start_time, end_time, break_duration_mins, working_hours, grace_period_mins, is_overnight, weekly_holidays, color, description, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       start_time = VALUES(start_time),
       end_time = VALUES(end_time),
       break_duration_mins = VALUES(break_duration_mins),
       working_hours = VALUES(working_hours),
       grace_period_mins = VALUES(grace_period_mins),
       is_overnight = VALUES(is_overnight),
       weekly_holidays = VALUES(weekly_holidays),
       color = VALUES(color),
       description = VALUES(description)`,
    [
      toStr(shift.id, `shift-${Date.now()}`),
      toStr(shift.name, 'General Shift'),
      toStr(shift.start_time, '09:00'),
      toStr(shift.end_time, '17:00'),
      toNum(shift.break_duration_mins, 60),
      toNum(shift.working_hours, 8),
      toNum(shift.grace_period_mins, 15),
      shift.is_overnight ? 1 : 0,
      toJsonString(shift.weekly_holidays, ['Sat', 'Sun']),
      toStr(shift.color, '#3B82F6'),
      toStr(shift.description, ''),
      toStr(shift.created_at, new Date().toISOString())
    ]
  );
}

async function upsertEmployeeMySql(pool, emp) {
  await pool.execute(
    `INSERT INTO employees (
       id, company_id, full_name, email, secondary_email, phone, phone_number,
       department, designation, joining_date, salary_type, monthly_salary,
       daily_rate, salary_per_day, standard_hours, standard_hours_per_day,
       overtime_rate, overtime_rate_per_hour, assigned_shift_id, status,
       allocated_paid_leaves, password, avatar_color, avatar_url, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       company_id = VALUES(company_id),
       full_name = VALUES(full_name),
       email = VALUES(email),
       secondary_email = VALUES(secondary_email),
       phone = VALUES(phone),
       phone_number = VALUES(phone_number),
       department = VALUES(department),
       designation = VALUES(designation),
       joining_date = VALUES(joining_date),
       salary_type = VALUES(salary_type),
       monthly_salary = VALUES(monthly_salary),
       daily_rate = VALUES(daily_rate),
       salary_per_day = VALUES(salary_per_day),
       standard_hours = VALUES(standard_hours),
       standard_hours_per_day = VALUES(standard_hours_per_day),
       overtime_rate = VALUES(overtime_rate),
       overtime_rate_per_hour = VALUES(overtime_rate_per_hour),
       assigned_shift_id = VALUES(assigned_shift_id),
       status = VALUES(status),
       allocated_paid_leaves = VALUES(allocated_paid_leaves),
       password = VALUES(password),
       avatar_color = VALUES(avatar_color),
       avatar_url = VALUES(avatar_url)`,
    [
      toStr(emp.id, `WT-${Date.now()}`),
      toStr(emp.company_id, ''),
      toStr(emp.full_name, 'Employee'),
      toStr(emp.email, ''),
      emp.secondary_email ?? null,
      toStr(emp.phone || emp.phone_number, ''),
      toStr(emp.phone_number || emp.phone, ''),
      toStr(emp.department, 'Engineering'),
      toStr(emp.designation, 'Staff'),
      toStr(emp.joining_date, new Date().toISOString().split('T')[0]),
      toStr(emp.salary_type, 'monthly'),
      toNum(emp.monthly_salary, 0),
      toNum(emp.daily_rate ?? emp.salary_per_day, 0),
      toNum(emp.salary_per_day ?? emp.daily_rate, 0),
      toNum(emp.standard_hours ?? emp.standard_hours_per_day, 8),
      toNum(emp.standard_hours_per_day ?? emp.standard_hours, 8),
      toNum(emp.overtime_rate ?? emp.overtime_rate_per_hour, 0),
      toNum(emp.overtime_rate_per_hour ?? emp.overtime_rate, 0),
      toStr(emp.assigned_shift_id, 'shift-2'),
      toStr(emp.status, 'Active'),
      toNullableInt(emp.allocated_paid_leaves),
      emp.password ?? null,
      toStr(emp.avatar_color, '#3B82F6'),
      emp.avatar_url ?? null,
      toStr(emp.created_at, new Date().toISOString())
    ]
  );
}

async function upsertAttendanceMySql(pool, att) {
  await pool.execute(
    `INSERT INTO attendance (
       id, employee_id, date, shift_id, check_in, check_out,
       total_hours, regular_hours, overtime_hours, status, late_minutes,
       is_manual, punch_method, punch_location, device_info,
       face_verified, verified_company_location, notes, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       employee_id = VALUES(employee_id),
       date = VALUES(date),
       shift_id = VALUES(shift_id),
       check_in = VALUES(check_in),
       check_out = VALUES(check_out),
       total_hours = VALUES(total_hours),
       regular_hours = VALUES(regular_hours),
       overtime_hours = VALUES(overtime_hours),
       status = VALUES(status),
       late_minutes = VALUES(late_minutes),
       is_manual = VALUES(is_manual),
       punch_method = VALUES(punch_method),
       punch_location = VALUES(punch_location),
       device_info = VALUES(device_info),
       face_verified = VALUES(face_verified),
       verified_company_location = VALUES(verified_company_location),
       notes = VALUES(notes)`,
    [
      toStr(att.id, `att-${Date.now()}`),
      toStr(att.employee_id, ''),
      toStr(att.date, new Date().toISOString().split('T')[0]),
      att.shift_id || null,
      att.check_in ?? null,
      att.check_out ?? null,
      toNum(att.total_hours, 0),
      toNum(att.regular_hours, 0),
      toNum(att.overtime_hours, 0),
      toStr(att.status, 'Present'),
      toNum(att.late_minutes, 0),
      att.is_manual ? 1 : 0,
      att.punch_method ?? null,
      att.punch_location ?? null,
      att.device_info ?? null,
      att.face_verified ? 1 : 0,
      att.verified_company_location ? 1 : 0,
      toStr(att.notes, ''),
      toStr(att.created_at, new Date().toISOString())
    ]
  );
}

async function upsertOvertimeMySql(pool, ot) {
  await pool.execute(
    `INSERT INTO overtime_records (
       id, employee_id, date, regular_hours, actual_hours, ot_hours,
       ot_rate, payment, status, notes, approved_by, reviewed_at, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       regular_hours = VALUES(regular_hours),
       actual_hours = VALUES(actual_hours),
       ot_hours = VALUES(ot_hours),
       ot_rate = VALUES(ot_rate),
       payment = VALUES(payment),
       status = VALUES(status),
       notes = VALUES(notes),
       approved_by = VALUES(approved_by),
       reviewed_at = VALUES(reviewed_at)`,
    [
      toStr(ot.id, `ot-${Date.now()}`),
      toStr(ot.employee_id, ''),
      toStr(ot.date, new Date().toISOString().split('T')[0]),
      toNum(ot.regular_hours, 8),
      toNum(ot.actual_hours, 0),
      toNum(ot.ot_hours, 0),
      toNum(ot.ot_rate, 0),
      toNum(ot.payment, 0),
      toStr(ot.status, 'Pending'),
      toStr(ot.notes, ''),
      ot.approved_by ?? null,
      ot.reviewed_at ?? null,
      toStr(ot.created_at, new Date().toISOString())
    ]
  );
}

async function upsertLeaveMySql(pool, leave) {
  await pool.execute(
    `INSERT INTO leave_requests (
       id, employee_id, leave_type, start_date, end_date, days_count,
       is_paid, reason, status, remaining_after_leave, remaining_paid_leaves,
       reviewed_by, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       leave_type = VALUES(leave_type),
       start_date = VALUES(start_date),
       end_date = VALUES(end_date),
       days_count = VALUES(days_count),
       is_paid = VALUES(is_paid),
       reason = VALUES(reason),
       status = VALUES(status),
       remaining_after_leave = VALUES(remaining_after_leave),
       remaining_paid_leaves = VALUES(remaining_paid_leaves),
       reviewed_by = VALUES(reviewed_by)`,
    [
      toStr(leave.id, `lv-${Date.now()}`),
      toStr(leave.employee_id, ''),
      toStr(leave.leave_type, 'Casual Leave'),
      toStr(leave.start_date, new Date().toISOString().split('T')[0]),
      toStr(leave.end_date, new Date().toISOString().split('T')[0]),
      toNum(leave.days_count, 1),
      leave.is_paid !== false ? 1 : 0,
      toStr(leave.reason, ''),
      toStr(leave.status, 'Pending'),
      toNullableInt(leave.remaining_after_leave),
      toNullableInt(leave.remaining_paid_leaves),
      leave.reviewed_by ?? null,
      toStr(leave.created_at, new Date().toISOString())
    ]
  );
}

async function upsertPayrollMySql(pool, rec) {
  await pool.execute(
    `INSERT INTO payroll_records (
       id, month_year, employee_id, salary_type, basic_pay, per_day_rate,
       working_days_in_month, present_days, paid_leaves, unpaid_leaves,
       ot_hours, ot_pay, bonus, deductions, net_salary, status,
       payment_date, payslip_number, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       salary_type = VALUES(salary_type),
       basic_pay = VALUES(basic_pay),
       per_day_rate = VALUES(per_day_rate),
       working_days_in_month = VALUES(working_days_in_month),
       present_days = VALUES(present_days),
       paid_leaves = VALUES(paid_leaves),
       unpaid_leaves = VALUES(unpaid_leaves),
       ot_hours = VALUES(ot_hours),
       ot_pay = VALUES(ot_pay),
       bonus = VALUES(bonus),
       deductions = VALUES(deductions),
       net_salary = VALUES(net_salary),
       status = VALUES(status),
       payment_date = VALUES(payment_date),
       payslip_number = VALUES(payslip_number)`,
    [
      toStr(rec.id, `pay-${Date.now()}`),
      toStr(rec.month_year, ''),
      toStr(rec.employee_id, ''),
      toStr(rec.salary_type, 'monthly'),
      toNum(rec.basic_pay, 0),
      toNum(rec.per_day_rate, 0),
      toNum(rec.working_days_in_month, 22),
      toNum(rec.present_days, 0),
      toNum(rec.paid_leaves, 0),
      toNum(rec.unpaid_leaves, 0),
      toNum(rec.ot_hours, 0),
      toNum(rec.ot_pay, 0),
      toNum(rec.bonus, 0),
      toNum(rec.deductions, 0),
      toNum(rec.net_salary, 0),
      toStr(rec.status, 'Processed'),
      rec.payment_date ?? null,
      toStr(rec.payslip_number, ''),
      toStr(rec.created_at, new Date().toISOString())
    ]
  );
}

async function upsertSmsLogMySql(pool, log) {
  await pool.execute(
    `INSERT INTO sms_logs (
       id, employee_id, phone, message_type, date_for, message_body,
       status, error_message, gateway_response, sent_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       status = VALUES(status),
       error_message = VALUES(error_message),
       gateway_response = VALUES(gateway_response),
       sent_at = VALUES(sent_at)`,
    [
      toStr(log.id, `sms-${Date.now()}`),
      toStr(log.employee_id, 'unknown'),
      toStr(log.phone, ''),
      toStr(log.message_type, 'absence_alert'),
      toStr(log.date_for, new Date().toISOString().split('T')[0]),
      toStr(log.message_body, ''),
      toStr(log.status, 'Pending'),
      log.error_message ?? null,
      log.gateway_response ?? null,
      toStr(log.sent_at, new Date().toISOString())
    ]
  );
}

async function upsertActivityMySql(pool, act) {
  await pool.execute(
    `INSERT INTO activities (id, title, description, type, created_at)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       title = VALUES(title),
       description = VALUES(description),
       type = VALUES(type)`,
    [
      toStr(act.id, `act-${Date.now()}`),
      toStr(act.title, 'Activity'),
      toStr(act.description, ''),
      toStr(act.type, 'general'),
      toStr(act.created_at, new Date().toISOString())
    ]
  );
}

async function upsertMessageMySql(pool, msg) {
  await pool.execute(
    `INSERT INTO chat_messages (
       id, type, category, company_id, sender_id, sender_name, sender_role,
       receiver_id, receiver_name, content, task_title, priority,
       assigned_to, assigned_to_name, task_status, doubt_topic,
       is_resolved, resolution, resolved_by, resolved_at,
       completed_by, completed_at, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       content = VALUES(content),
       task_title = VALUES(task_title),
       priority = VALUES(priority),
       assigned_to = VALUES(assigned_to),
       assigned_to_name = VALUES(assigned_to_name),
       task_status = VALUES(task_status),
       doubt_topic = VALUES(doubt_topic),
       is_resolved = VALUES(is_resolved),
       resolution = VALUES(resolution),
       resolved_by = VALUES(resolved_by),
       resolved_at = VALUES(resolved_at),
       completed_by = VALUES(completed_by),
       completed_at = VALUES(completed_at)`,
    [
      toStr(msg.id, `msg-${Date.now()}`),
      toStr(msg.type, 'common'),
      toStr(msg.category, 'general'),
      toStr(msg.company_id, ''),
      toStr(msg.sender_id, ''),
      toStr(msg.sender_name, 'Team Member'),
      toStr(msg.sender_role, 'employee'),
      msg.receiver_id ?? null,
      msg.receiver_name ?? null,
      toStr(msg.content, ''),
      msg.task_title ?? null,
      toStr(msg.priority, 'Normal'),
      msg.assigned_to ?? null,
      msg.assigned_to_name ?? null,
      msg.task_status ?? null,
      msg.doubt_topic ?? null,
      msg.is_resolved ? 1 : 0,
      msg.resolution ?? null,
      msg.resolved_by ?? null,
      msg.resolved_at ?? null,
      msg.completed_by ?? null,
      msg.completed_at ?? null,
      toStr(msg.created_at, new Date().toISOString())
    ]
  );
}

// ============================================================================
// MySQL Schema Bootstrap & Hydration
// ============================================================================

async function ensureMySqlTables(pool) {
  const statements = [
    `CREATE TABLE IF NOT EXISTS companies (
      id VARCHAR(64) PRIMARY KEY,
      code VARCHAR(32) NOT NULL,
      name VARCHAR(255) NOT NULL,
      industry VARCHAR(255) DEFAULT 'Technology & Business Services',
      currency VARCHAR(16) DEFAULT 'USD',
      currency_symbol VARCHAR(16) DEFAULT '$',
      email VARCHAR(255) DEFAULT '',
      phone VARCHAR(64) DEFAULT '',
      address TEXT,
      country VARCHAR(100) DEFAULT 'USA',
      is_default TINYINT(1) DEFAULT 0,
      created_at VARCHAR(64)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS company_settings (
      id INT PRIMARY KEY DEFAULT 1,
      company_name VARCHAR(255) NOT NULL DEFAULT 'Zyrolix',
      company_email VARCHAR(255) NOT NULL DEFAULT 'zyrolix26@gmail.com',
      phone_number VARCHAR(64) DEFAULT '+1 (212) 555-0100',
      company_address TEXT,
      working_days JSON,
      holidays JSON,
      standard_hours_per_day DECIMAL(5, 2) DEFAULT 8.00,
      timezone VARCHAR(100) DEFAULT 'America/New_York',
      workday_starts_at VARCHAR(20) DEFAULT '09:00',
      workday_ends_at VARCHAR(20) DEFAULT '17:00',
      late_grace_period_mins INT DEFAULT 15,
      half_day_min_hours DECIMAL(5, 2) DEFAULT 4.00,
      allow_manual_attendance TINYINT(1) DEFAULT 1,
      currency VARCHAR(16) DEFAULT 'USD',
      currency_symbol VARCHAR(16) DEFAULT '$',
      payday_type VARCHAR(64) DEFAULT 'Last working day',
      daily_salary_divisor VARCHAR(64) DEFAULT 'Working days in month',
      default_ot_multiplier DECIMAL(5, 2) DEFAULT 1.50,
      sms_provider VARCHAR(50) DEFAULT 'twilio',
      sms_account_sid VARCHAR(255) DEFAULT '',
      sms_auth_token VARCHAR(255) DEFAULT '',
      sms_from_phone VARCHAR(64) DEFAULT '',
      sms_msg91_auth_key VARCHAR(255) DEFAULT '',
      sms_msg91_sender_id VARCHAR(64) DEFAULT '',
      sms_msg91_dlt_template_id VARCHAR(100) DEFAULT '',
      sms_auto_notify_absent TINYINT(1) DEFAULT 1,
      sms_absent_template TEXT,
      sms_auto_notify_shift_reminder TINYINT(1) DEFAULT 1,
      sms_shift_reminder_template TEXT,
      sms_shift_checkout_reminder_template TEXT,
      default_paid_leaves_per_year INT DEFAULT 18,
      theme_preference VARCHAR(20) DEFAULT 'dark',
      auto_attendance JSON,
      admin_name VARCHAR(255) DEFAULT NULL,
      admin_role_title VARCHAR(255) DEFAULT NULL,
      admin_email VARCHAR(255) DEFAULT NULL,
      admin_phone VARCHAR(64) DEFAULT NULL,
      admin_department VARCHAR(255) DEFAULT NULL,
      admin_password VARCHAR(255) DEFAULT NULL,
      extra_config JSON
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS employers (
      id VARCHAR(64) PRIMARY KEY,
      company_id VARCHAR(64) DEFAULT 'comp-acme-default',
      company_name VARCHAR(255) DEFAULT '',
      name VARCHAR(150) NOT NULL,
      email VARCHAR(150) NOT NULL,
      phone VARCHAR(64) DEFAULT '',
      title VARCHAR(150) DEFAULT 'Workspace Administrator',
      access_level VARCHAR(64) DEFAULT 'Super Admin',
      permissions JSON,
      password VARCHAR(255) DEFAULT NULL,
      created_at VARCHAR(64),
      INDEX idx_employers_email (email),
      INDEX idx_employers_company (company_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS shifts (
      id VARCHAR(64) PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      start_time VARCHAR(20) NOT NULL,
      end_time VARCHAR(20) NOT NULL,
      break_duration_mins INT DEFAULT 60,
      working_hours DECIMAL(5, 2) DEFAULT 8.00,
      grace_period_mins INT DEFAULT 15,
      is_overnight TINYINT(1) DEFAULT 0,
      weekly_holidays JSON,
      color VARCHAR(32) DEFAULT '#3B82F6',
      description TEXT,
      created_at VARCHAR(64)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS employees (
      id VARCHAR(64) PRIMARY KEY,
      company_id VARCHAR(64) DEFAULT 'comp-acme-default',
      full_name VARCHAR(150) NOT NULL,
      email VARCHAR(150) NOT NULL,
      secondary_email VARCHAR(150) DEFAULT NULL,
      phone VARCHAR(64) DEFAULT '',
      phone_number VARCHAR(64) DEFAULT '',
      department VARCHAR(100) NOT NULL DEFAULT 'Engineering',
      designation VARCHAR(100) NOT NULL DEFAULT 'Staff',
      joining_date VARCHAR(32) NOT NULL,
      salary_type VARCHAR(20) NOT NULL DEFAULT 'monthly',
      monthly_salary DECIMAL(12, 2) DEFAULT 0.00,
      daily_rate DECIMAL(10, 2) DEFAULT 0.00,
      salary_per_day DECIMAL(10, 2) DEFAULT 0.00,
      standard_hours DECIMAL(5, 2) DEFAULT 8.00,
      standard_hours_per_day DECIMAL(5, 2) DEFAULT 8.00,
      overtime_rate DECIMAL(10, 2) DEFAULT 0.00,
      overtime_rate_per_hour DECIMAL(10, 2) DEFAULT 0.00,
      assigned_shift_id VARCHAR(64) DEFAULT 'shift-2',
      status VARCHAR(32) NOT NULL DEFAULT 'Active',
      allocated_paid_leaves INT DEFAULT NULL,
      password VARCHAR(255) DEFAULT NULL,
      avatar_color VARCHAR(32) DEFAULT '#3B82F6',
      avatar_url TEXT,
      created_at VARCHAR(64),
      INDEX idx_employees_email (email),
      INDEX idx_employees_company (company_id),
      INDEX idx_employees_shift (assigned_shift_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS attendance (
      id VARCHAR(64) PRIMARY KEY,
      employee_id VARCHAR(64) NOT NULL,
      date VARCHAR(32) NOT NULL,
      shift_id VARCHAR(64),
      check_in VARCHAR(32),
      check_out VARCHAR(32),
      total_hours DECIMAL(6, 2) DEFAULT 0.00,
      regular_hours DECIMAL(6, 2) DEFAULT 0.00,
      overtime_hours DECIMAL(6, 2) DEFAULT 0.00,
      status VARCHAR(32) NOT NULL DEFAULT 'Present',
      late_minutes INT DEFAULT 0,
      is_manual TINYINT(1) DEFAULT 0,
      punch_method VARCHAR(64) DEFAULT NULL,
      punch_location VARCHAR(255) DEFAULT NULL,
      device_info VARCHAR(255) DEFAULT NULL,
      face_verified TINYINT(1) DEFAULT 0,
      verified_company_location TINYINT(1) DEFAULT 0,
      notes TEXT,
      created_at VARCHAR(64),
      INDEX idx_attendance_date (date),
      INDEX idx_attendance_employee (employee_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS overtime_records (
      id VARCHAR(64) PRIMARY KEY,
      employee_id VARCHAR(64) NOT NULL,
      date VARCHAR(32) NOT NULL,
      regular_hours DECIMAL(6, 2) DEFAULT 8.00,
      actual_hours DECIMAL(6, 2) DEFAULT 0.00,
      ot_hours DECIMAL(6, 2) DEFAULT 0.00,
      ot_rate DECIMAL(10, 2) DEFAULT 0.00,
      payment DECIMAL(10, 2) DEFAULT 0.00,
      status VARCHAR(32) NOT NULL DEFAULT 'Pending',
      notes TEXT,
      approved_by VARCHAR(100) DEFAULT NULL,
      reviewed_at VARCHAR(64) DEFAULT NULL,
      created_at VARCHAR(64),
      INDEX idx_overtime_date (date),
      INDEX idx_overtime_employee (employee_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS leave_requests (
      id VARCHAR(64) PRIMARY KEY,
      employee_id VARCHAR(64) NOT NULL,
      leave_type VARCHAR(64) NOT NULL,
      start_date VARCHAR(32) NOT NULL,
      end_date VARCHAR(32) NOT NULL,
      days_count INT NOT NULL DEFAULT 1,
      is_paid TINYINT(1) DEFAULT 1,
      reason TEXT,
      status VARCHAR(32) NOT NULL DEFAULT 'Pending',
      remaining_after_leave INT DEFAULT NULL,
      remaining_paid_leaves INT DEFAULT NULL,
      reviewed_by VARCHAR(100) DEFAULT NULL,
      created_at VARCHAR(64),
      INDEX idx_leaves_employee (employee_id),
      INDEX idx_leaves_status (status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS payroll_records (
      id VARCHAR(64) PRIMARY KEY,
      month_year VARCHAR(16) NOT NULL,
      employee_id VARCHAR(64) NOT NULL,
      salary_type VARCHAR(20) NOT NULL,
      basic_pay DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      per_day_rate DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      working_days_in_month INT DEFAULT 22,
      present_days INT DEFAULT 0,
      paid_leaves INT DEFAULT 0,
      unpaid_leaves INT DEFAULT 0,
      ot_hours DECIMAL(6, 2) DEFAULT 0.00,
      ot_pay DECIMAL(10, 2) DEFAULT 0.00,
      bonus DECIMAL(10, 2) DEFAULT 0.00,
      deductions DECIMAL(10, 2) DEFAULT 0.00,
      net_salary DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
      status VARCHAR(32) DEFAULT 'Processed',
      payment_date VARCHAR(32),
      payslip_number VARCHAR(100),
      created_at VARCHAR(64),
      INDEX idx_payroll_month (month_year),
      INDEX idx_payroll_employee (employee_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS sms_logs (
      id VARCHAR(64) PRIMARY KEY,
      employee_id VARCHAR(64) NOT NULL,
      phone VARCHAR(64) NOT NULL,
      message_type VARCHAR(64) DEFAULT 'absence_alert',
      date_for VARCHAR(32) NOT NULL,
      message_body TEXT NOT NULL,
      status VARCHAR(32) NOT NULL DEFAULT 'Pending',
      error_message TEXT,
      gateway_response TEXT,
      sent_at VARCHAR(64),
      INDEX idx_sms_logs_date (date_for),
      INDEX idx_sms_logs_employee (employee_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS activities (
      id VARCHAR(64) PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      type VARCHAR(50) DEFAULT 'general',
      created_at VARCHAR(64)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

    `CREATE TABLE IF NOT EXISTS chat_messages (
      id VARCHAR(64) PRIMARY KEY,
      type VARCHAR(20) NOT NULL DEFAULT 'common',
      category VARCHAR(32) NOT NULL DEFAULT 'general',
      company_id VARCHAR(64) DEFAULT 'comp-acme-default',
      sender_id VARCHAR(64) NOT NULL,
      sender_name VARCHAR(150) NOT NULL,
      sender_role VARCHAR(32) DEFAULT 'employee',
      receiver_id VARCHAR(64) DEFAULT NULL,
      receiver_name VARCHAR(150) DEFAULT NULL,
      content TEXT NOT NULL,
      task_title VARCHAR(255) DEFAULT NULL,
      priority VARCHAR(32) DEFAULT 'Normal',
      assigned_to VARCHAR(64) DEFAULT NULL,
      assigned_to_name VARCHAR(150) DEFAULT NULL,
      task_status VARCHAR(32) DEFAULT NULL,
      doubt_topic VARCHAR(255) DEFAULT NULL,
      is_resolved TINYINT(1) DEFAULT 0,
      resolution TEXT,
      resolved_by VARCHAR(150) DEFAULT NULL,
      resolved_at VARCHAR(64) DEFAULT NULL,
      completed_by VARCHAR(150) DEFAULT NULL,
      completed_at VARCHAR(64) DEFAULT NULL,
      created_at VARCHAR(64),
      INDEX idx_chat_company (company_id),
      INDEX idx_chat_type (type),
      INDEX idx_chat_sender (sender_id),
      INDEX idx_chat_receiver (receiver_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
  ];

  for (const sql of statements) {
    await pool.execute(sql);
  }
}

async function seedMySqlIfEmpty(pool) {
  const [[shiftCountRow]] = await pool.execute('SELECT COUNT(*) AS cnt FROM shifts');

  const needsInitialSeed = shiftCountRow.cnt === 0;
  if (!needsInitialSeed) return;

  console.log('[MySQL] Empty database detected. Seeding initial WorkTrack tables into MySQL...');
  const seed = loadLocalSeedOrJson();

  await upsertSettingsMySql(pool, seed.settings);
  for (const comp of seed.companies) await upsertCompanyMySql(pool, comp);
  for (const employer of seed.employers) await upsertEmployerMySql(pool, employer);
  for (const shift of seed.shifts) await upsertShiftMySql(pool, shift);
  for (const emp of seed.employees) await upsertEmployeeMySql(pool, emp);
  for (const att of seed.attendance) await upsertAttendanceMySql(pool, att);
  for (const ot of seed.overtime) await upsertOvertimeMySql(pool, ot);
  for (const leave of seed.leaves) await upsertLeaveMySql(pool, leave);
  for (const pay of seed.payroll) await upsertPayrollMySql(pool, pay);
  for (const sms of seed.smsLogs) await upsertSmsLogMySql(pool, sms);
  for (const act of seed.activities) await upsertActivityMySql(pool, act);
  for (const msg of seed.messages) await upsertMessageMySql(pool, msg);

  console.log(`[MySQL] Seeded ${seed.employees.length} employees, ${seed.shifts.length} shifts, and ${seed.companies.length} companies.`);
}

async function hydrateCacheFromMySql(pool) {
  const [settingsRows] = await pool.execute('SELECT * FROM company_settings WHERE id = 1 LIMIT 1');
  const [companyRows] = await pool.execute('SELECT * FROM companies ORDER BY is_default DESC, created_at DESC');
  const [employerRows] = await pool.execute('SELECT * FROM employers');
  const [shiftRows] = await pool.execute('SELECT * FROM shifts');
  const [employeeRows] = await pool.execute('SELECT * FROM employees');
  const [attendanceRows] = await pool.execute('SELECT * FROM attendance');
  const [overtimeRows] = await pool.execute('SELECT * FROM overtime_records');
  const [leaveRows] = await pool.execute('SELECT * FROM leave_requests');
  const [payrollRows] = await pool.execute('SELECT * FROM payroll_records');
  const [smsRows] = await pool.execute('SELECT * FROM sms_logs');
  const [activityRows] = await pool.execute('SELECT * FROM activities ORDER BY created_at DESC LIMIT 50');
  const [messageRows] = await pool.execute('SELECT * FROM chat_messages');

  let settings = { ...defaultSettings };
  if (settingsRows.length > 0) {
    const row = settingsRows[0];
    const extra = parseJsonField(row.extra_config, {});
    settings = {
      ...defaultSettings,
      ...extra,
      ...row,
      working_days: parseJsonField(row.working_days, defaultSettings.working_days),
      holidays: parseJsonField(row.holidays, defaultSettings.holidays),
      auto_attendance: parseJsonField(row.auto_attendance, undefined),
      allow_manual_attendance: Boolean(row.allow_manual_attendance),
      sms_auto_notify_absent: Boolean(row.sms_auto_notify_absent),
      sms_auto_notify_shift_reminder: Boolean(row.sms_auto_notify_shift_reminder),
      standard_hours_per_day: Number(row.standard_hours_per_day ?? 8),
      half_day_min_hours: Number(row.half_day_min_hours ?? 4),
      default_ot_multiplier: Number(row.default_ot_multiplier ?? 1.5),
      late_grace_period_mins: Number(row.late_grace_period_mins ?? 15),
      default_paid_leaves_per_year: Number(row.default_paid_leaves_per_year ?? 18)
    };
    delete settings.extra_config;
  }

  dbCache = {
    settings,
    companies: companyRows.map(c => normalizeDefaultCompanyRecord({ ...c, is_default: Boolean(c.is_default) })),
    employers: employerRows.map(e => ({ ...e, permissions: parseJsonField(e.permissions, ['all']) })),
    shifts: shiftRows.map(s => ({
      ...s,
      is_overnight: Boolean(s.is_overnight),
      weekly_holidays: parseJsonField(s.weekly_holidays, ['Sat', 'Sun']),
      working_hours: Number(s.working_hours ?? 8),
      break_duration_mins: Number(s.break_duration_mins ?? 60),
      grace_period_mins: Number(s.grace_period_mins ?? 15)
    })),
    employees: employeeRows.map(e => ({
      ...e,
      monthly_salary: Number(e.monthly_salary ?? 0),
      daily_rate: Number(e.daily_rate ?? 0),
      salary_per_day: Number(e.salary_per_day ?? e.daily_rate ?? 0),
      standard_hours: Number(e.standard_hours ?? 8),
      standard_hours_per_day: Number(e.standard_hours_per_day ?? e.standard_hours ?? 8),
      overtime_rate: Number(e.overtime_rate ?? 0),
      overtime_rate_per_hour: Number(e.overtime_rate_per_hour ?? e.overtime_rate ?? 0)
    })),
    attendance: attendanceRows.map(a => ({
      ...a,
      total_hours: Number(a.total_hours ?? 0),
      regular_hours: Number(a.regular_hours ?? 0),
      overtime_hours: Number(a.overtime_hours ?? 0),
      late_minutes: Number(a.late_minutes ?? 0),
      is_manual: Boolean(a.is_manual),
      face_verified: Boolean(a.face_verified),
      verified_company_location: Boolean(a.verified_company_location)
    })),
    overtime: overtimeRows.map(o => ({
      ...o,
      regular_hours: Number(o.regular_hours ?? 8),
      actual_hours: Number(o.actual_hours ?? 0),
      ot_hours: Number(o.ot_hours ?? 0),
      ot_rate: Number(o.ot_rate ?? 0),
      payment: Number(o.payment ?? 0)
    })),
    leaves: leaveRows.map(l => ({
      ...l,
      days_count: Number(l.days_count ?? 1),
      is_paid: Boolean(l.is_paid)
    })),
    payroll: payrollRows.map(p => ({
      ...p,
      basic_pay: Number(p.basic_pay ?? 0),
      per_day_rate: Number(p.per_day_rate ?? 0),
      working_days_in_month: Number(p.working_days_in_month ?? 22),
      present_days: Number(p.present_days ?? 0),
      paid_leaves: Number(p.paid_leaves ?? 0),
      unpaid_leaves: Number(p.unpaid_leaves ?? 0),
      ot_hours: Number(p.ot_hours ?? 0),
      ot_pay: Number(p.ot_pay ?? 0),
      bonus: Number(p.bonus ?? 0),
      deductions: Number(p.deductions ?? 0),
      net_salary: Number(p.net_salary ?? 0)
    })),
    smsLogs: smsRows,
    activities: activityRows,
    messages: messageRows.map(m => ({ ...m, is_resolved: Boolean(m.is_resolved) }))
  };
}

export async function initDatabase() {
  const cfg = getMySqlConfig();
  dbStatus.host = cfg.host;
  dbStatus.port = cfg.port;
  dbStatus.database = cfg.database;
  dbStatus.ssl = Boolean(cfg.ssl);

  const createConfiguredPool = () => {
    if (cfg.uri) {
      return mysql.createPool({
        uri: cfg.uri,
        waitForConnections: true,
        connectionLimit: cfg.connectionLimit,
        connectTimeout: cfg.connectTimeout,
        decimalNumbers: true,
        ...(cfg.ssl ? { ssl: cfg.ssl } : {})
      });
    }
    return mysql.createPool({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      database: cfg.database,
      waitForConnections: true,
      connectionLimit: cfg.connectionLimit,
      connectTimeout: cfg.connectTimeout,
      decimalNumbers: true,
      ...(cfg.ssl ? { ssl: cfg.ssl } : {})
    });
  };

  try {
    mysqlPool = createConfiguredPool();

    try {
      await mysqlPool.execute('SELECT 1');
    } catch (firstErr) {
      // Only try creating the database if it doesn't exist yet (avoids failing on hosted DBs without global CREATE DATABASE privilege)
      if (!cfg.uri && firstErr.code === 'ER_BAD_DB_ERROR') {
        await mysqlPool.end().catch(() => {});
        const bootstrapConn = await mysql.createConnection({
          host: cfg.host,
          port: cfg.port,
          user: cfg.user,
          password: cfg.password,
          connectTimeout: cfg.connectTimeout,
          ...(cfg.ssl ? { ssl: cfg.ssl } : {})
        });
        await bootstrapConn.execute(
          `CREATE DATABASE IF NOT EXISTS \`${cfg.database.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
        );
        await bootstrapConn.end();
        mysqlPool = createConfiguredPool();
        await mysqlPool.execute('SELECT 1');
      } else {
        throw firstErr;
      }
    }

    await ensureMySqlTables(mysqlPool);
    await seedMySqlIfEmpty(mysqlPool);
    await hydrateCacheFromMySql(mysqlPool);

    dbStatus.engine = 'mysql';
    dbStatus.mysqlConnected = true;
    dbStatus.lastSync = new Date().toISOString();
    dbStatus.error = null;

    console.log(`[MySQL] Connected to ${cfg.uri ? 'external MYSQL_URL' : `${cfg.host}:${cfg.port}/${cfg.database}`} (${dbCache.employees.length} employees loaded).`);
    return dbCache;
  } catch (err) {
    if (mysqlPool) {
      await mysqlPool.end().catch(() => {});
    }
    mysqlPool = null;
    dbStatus.engine = 'json-fallback';
    dbStatus.mysqlConnected = false;
    dbStatus.error = err.message;

    if (process.env.MYSQL_REQUIRED === 'true') {
      console.error(`[MySQL] Connection required but failed (${err.message}).`);
      throw err;
    }

    console.warn(
      `[Database] MySQL not reachable at ${cfg.host}:${cfg.port} (${err.code || err.message}) — running with local JSON fallback. Start MySQL or configure server/.env to persist directly to MySQL.`
    );
    return loadDatabase();
  }
}

export async function syncFromMySql() {
  if (!mysqlPool || !dbStatus.mysqlConnected) {
    return initDatabase();
  }
  await Promise.allSettled([...pendingWrites]);
  await hydrateCacheFromMySql(mysqlPool);
  dbStatus.lastSync = new Date().toISOString();
  return dbCache;
}

export async function closeDatabase() {
  await Promise.allSettled([...pendingWrites]);
  if (mysqlPool) {
    await mysqlPool.end();
    mysqlPool = null;
    dbStatus.mysqlConnected = false;
  }
}

export function loadDatabase() {
  if (dbCache) return dbCache;

  dbCache = loadLocalSeedOrJson();
  if (!mysqlPool) {
    dbStatus.engine = 'json-fallback';
    dbStatus.mysqlConnected = false;
  }
  saveDatabase();
  return dbCache;
}

export function saveDatabase() {
  if (!dbCache) return;
  if (dbStatus.mysqlConnected && process.env.MYSQL_DISABLE_JSON_CACHE === 'true') return;
  ensureDataDirectory();
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(dbCache, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing database backup to disk:', err);
  }
}

// Helper methods for queries (synchronous memory view + write-through MySQL persistence)
export const db = {
  get: () => loadDatabase(),
  save: () => saveDatabase(),
  init: initDatabase,
  syncFromMySql,
  close: closeDatabase,
  flush: async () => {
    await Promise.allSettled([...pendingWrites]);
  },
  query,
  getPool,
  getStatus: getDatabaseStatus,
  schemaPath: MYSQL_SCHEMA_FILE,

  // Settings
  getSettings: () => loadDatabase().settings,
  updateSettings: (newSettings) => {
    const data = loadDatabase();
    data.settings = { ...data.settings, ...newSettings };
    saveDatabase();
    syncToMySql(pool => upsertSettingsMySql(pool, data.settings));
    return data.settings;
  },

  // Shifts
  getShifts: () => loadDatabase().shifts,
  getShiftById: (id) => loadDatabase().shifts.find(s => s.id === id),
  saveShift: (shift) => {
    const data = loadDatabase();
    const idx = data.shifts.findIndex(s => s.id === shift.id);
    if (idx >= 0) {
      data.shifts[idx] = { ...data.shifts[idx], ...shift };
    } else {
      data.shifts.push(shift);
    }
    const saved = idx >= 0 ? data.shifts[idx] : shift;
    saveDatabase();
    syncToMySql(pool => upsertShiftMySql(pool, saved));
    return saved;
  },
  deleteShift: (id) => {
    const data = loadDatabase();
    data.shifts = data.shifts.filter(s => s.id !== id);
    saveDatabase();
    syncToMySql(pool => pool.execute('DELETE FROM shifts WHERE id = ?', [id]));
    return true;
  },

  // Employees
  getEmployees: () => loadDatabase().employees,
  getEmployeeById: (id) => loadDatabase().employees.find(e => e.id === id),
  saveEmployee: (emp) => {
    const data = loadDatabase();
    const idx = data.employees.findIndex(e => e.id === emp.id);
    if (idx >= 0) {
      data.employees[idx] = { ...data.employees[idx], ...emp };
    } else {
      data.employees.push(emp);
    }
    const saved = idx >= 0 ? data.employees[idx] : emp;
    saveDatabase();
    syncToMySql(pool => upsertEmployeeMySql(pool, saved));
    return saved;
  },
  deleteEmployee: (id) => {
    const data = loadDatabase();
    data.employees = data.employees.filter(e => e.id !== id);
    saveDatabase();
    syncToMySql(pool => pool.execute('DELETE FROM employees WHERE id = ?', [id]));
    return true;
  },

  // Attendance
  getAttendance: () => loadDatabase().attendance,
  getAttendanceById: (id) => loadDatabase().attendance.find(a => a.id === id),
  saveAttendance: (att) => {
    const data = loadDatabase();
    const idx = data.attendance.findIndex(a => a.id === att.id);
    if (idx >= 0) {
      data.attendance[idx] = { ...data.attendance[idx], ...att };
    } else {
      data.attendance.unshift(att);
    }
    const saved = idx >= 0 ? data.attendance[idx] : att;
    saveDatabase();
    syncToMySql(pool => upsertAttendanceMySql(pool, saved));
    return saved;
  },
  deleteAttendance: (id) => {
    const data = loadDatabase();
    data.attendance = data.attendance.filter(a => a.id !== id);
    saveDatabase();
    syncToMySql(pool => pool.execute('DELETE FROM attendance WHERE id = ?', [id]));
    return true;
  },

  // Overtime
  getOvertime: () => loadDatabase().overtime,
  saveOvertime: (ot) => {
    const data = loadDatabase();
    const idx = data.overtime.findIndex(o => o.id === ot.id);
    if (idx >= 0) {
      data.overtime[idx] = { ...data.overtime[idx], ...ot };
    } else {
      data.overtime.unshift(ot);
    }
    const saved = idx >= 0 ? data.overtime[idx] : ot;
    saveDatabase();
    syncToMySql(pool => upsertOvertimeMySql(pool, saved));
    return saved;
  },

  // Leaves
  getLeaves: () => loadDatabase().leaves,
  saveLeave: (leave) => {
    const data = loadDatabase();
    const idx = data.leaves.findIndex(l => l.id === leave.id);
    if (idx >= 0) {
      data.leaves[idx] = { ...data.leaves[idx], ...leave };
    } else {
      data.leaves.unshift(leave);
    }
    const saved = idx >= 0 ? data.leaves[idx] : leave;
    saveDatabase();
    syncToMySql(pool => upsertLeaveMySql(pool, saved));
    return saved;
  },
  getEmployeeLeaveBalance: (employeeId) => {
    const data = loadDatabase();
    const emp = data.employees?.find(e => e.id === employeeId);
    const settings = data.settings || {};
    const allocated = Number(emp?.allocated_paid_leaves ?? settings.default_paid_leaves_per_year ?? 18);

    const approvedPaidLeaves = (data.leaves || []).filter(l =>
      l.employee_id === employeeId &&
      (l.is_paid !== false) &&
      l.status === 'Approved'
    );
    const used = approvedPaidLeaves.reduce((sum, l) => sum + (Number(l.days_count) || 1), 0);
    const remaining = Math.max(0, allocated - used);

    return {
      allocated,
      used,
      remaining
    };
  },

  // Payroll
  getPayroll: () => loadDatabase().payroll,
  savePayroll: (record) => {
    const data = loadDatabase();
    const idx = data.payroll.findIndex(p => p.id === record.id);
    if (idx >= 0) {
      data.payroll[idx] = { ...data.payroll[idx], ...record };
    } else {
      data.payroll.unshift(record);
    }
    const saved = idx >= 0 ? data.payroll[idx] : record;
    saveDatabase();
    syncToMySql(pool => upsertPayrollMySql(pool, saved));
    return saved;
  },

  // SMS Logs
  getSmsLogs: () => loadDatabase().smsLogs,
  saveSmsLog: (log) => {
    const data = loadDatabase();
    data.smsLogs.unshift(log);
    saveDatabase();
    syncToMySql(pool => upsertSmsLogMySql(pool, log));
    return log;
  },

  // Employers & Access Levels
  getEmployers: () => {
    const data = loadDatabase();
    if (!Array.isArray(data.employers)) {
      data.employers = [];
      saveDatabase();
    }
    return data.employers;
  },
  saveEmployer: (employer) => {
    const data = loadDatabase();
    if (!data.employers) data.employers = [];
    const idx = data.employers.findIndex(e => e.id === employer.id || e.email.toLowerCase() === employer.email.toLowerCase());
    if (idx >= 0) {
      data.employers[idx] = { ...data.employers[idx], ...employer };
    } else {
      data.employers.unshift(employer);
    }
    const saved = idx >= 0 ? data.employers[idx] : employer;
    saveDatabase();
    syncToMySql(pool => upsertEmployerMySql(pool, saved));
    return saved;
  },

  // Companies & Multi-Tenant Portals (no company portal exists initially)
  getCompanies: () => {
    const data = loadDatabase();
    if (!Array.isArray(data.companies)) {
      data.companies = [];
      saveDatabase();
    }
    return data.companies;
  },
  getCompanyById: (id) => {
    const companies = db.getCompanies();
    return companies.find(c => c.id === id || c.code.toLowerCase() === id.toLowerCase());
  },
  saveCompany: (company) => {
    const data = loadDatabase();
    if (!data.companies) data.companies = [];
    const idx = data.companies.findIndex(c => c.id === company.id);
    if (idx >= 0) {
      data.companies[idx] = { ...data.companies[idx], ...company };
    } else {
      data.companies.unshift(company);
    }
    const saved = idx >= 0 ? data.companies[idx] : company;
    saveDatabase();
    syncToMySql(pool => upsertCompanyMySql(pool, saved));
    return saved;
  },
  createCompanyPortal: ({
    name,
    code,
    industry,
    currency = 'USD',
    currency_symbol,
    adminName,
    adminEmail,
    adminPhone,
    country = 'USA',
    starterOption = 'clean'
  }) => {
    const data = loadDatabase();
    if (!data.companies) data.companies = [];

    const compId = `comp-${Date.now()}`;
    const cleanCode = (code || name.replace(/[^a-zA-Z]/g, '').slice(0, 4)).toUpperCase();
    const currSym = currency_symbol || (currency === 'INR' ? '₹' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$');

    const newCompany = {
      id: compId,
      code: cleanCode,
      name: name.trim(),
      industry: industry || 'Technology & Business Services',
      currency: currency || 'USD',
      currency_symbol: currSym,
      email: adminEmail?.trim() || `admin@${cleanCode.toLowerCase()}.com`,
      phone: adminPhone || '',
      country,
      is_default: false,
      created_at: new Date().toISOString()
    };

    data.companies.unshift(newCompany);

    const newAdmin = {
      id: `emp-${compId}-admin`,
      company_id: compId,
      company_name: name.trim(),
      name: adminName?.trim() || `${name} Admin`,
      email: adminEmail?.trim() || `admin@${cleanCode.toLowerCase()}.com`,
      phone: adminPhone || '',
      title: 'Managing Director & Workspace Owner',
      access_level: 'Super Admin',
      permissions: ['dashboard', 'employees', 'attendance', 'shifts', 'overtime', 'payroll', 'leaves', 'sms', 'reports', 'settings'],
      password: data.settings?.admin_password || defaultSettings.admin_password,
      created_at: new Date().toISOString()
    };
    if (!data.employers) data.employers = [];
    data.employers.unshift(newAdmin);

    if (data.companies.length === 1) {
      data.settings = {
        ...data.settings,
        company_name: newCompany.name,
        company_email: newCompany.email,
        phone_number: newCompany.phone || data.settings?.phone_number || '',
        currency: newCompany.currency,
        currency_symbol: newCompany.currency_symbol,
        admin_name: newAdmin.name,
        admin_email: newAdmin.email
      };
    }

    syncToMySql(async (pool) => {
      await upsertCompanyMySql(pool, newCompany);
      await upsertEmployerMySql(pool, newAdmin);
      if (data.companies.length === 1) {
        await upsertSettingsMySql(pool, data.settings);
      }
    });

    db.addActivity(
      `Company Portal Created: ${name.trim()}`,
      `Registered new company workspace with code ${cleanCode} and admin ${newAdmin.name}`,
      'company'
    );

    saveDatabase();
    return { company: newCompany, admin: newAdmin };
  },

  // Activities
  getActivities: () => loadDatabase().activities,
  addActivity: (title, description, type = 'general') => {
    const data = loadDatabase();
    const act = {
      id: `act-${Date.now()}`,
      title,
      description,
      type,
      created_at: new Date().toISOString()
    };
    data.activities.unshift(act);
    if (data.activities.length > 50) data.activities.pop();
    saveDatabase();
    syncToMySql(pool => upsertActivityMySql(pool, act));
    return act;
  },

  // Chat Messages (Common Team Feed & Private 1-on-1 Chats)
  getMessages: () => {
    const data = loadDatabase();
    if (!data.messages) data.messages = [...defaultMessages];
    return data.messages;
  },
  getMessageById: (id) => (loadDatabase().messages || []).find(m => m.id === id),
  saveMessage: (msg) => {
    const data = loadDatabase();
    if (!data.messages) data.messages = [...defaultMessages];
    const idx = data.messages.findIndex(m => m.id === msg.id);
    if (idx >= 0) {
      data.messages[idx] = { ...data.messages[idx], ...msg };
    } else {
      data.messages.push(msg);
    }
    const saved = idx >= 0 ? data.messages[idx] : msg;
    saveDatabase();
    syncToMySql(pool => upsertMessageMySql(pool, saved));
    return saved;
  },
  updateMessage: (id, updates) => {
    const data = loadDatabase();
    if (!data.messages) data.messages = [...defaultMessages];
    const idx = data.messages.findIndex(m => m.id === id);
    if (idx >= 0) {
      data.messages[idx] = { ...data.messages[idx], ...updates };
      const updated = data.messages[idx];
      saveDatabase();
      syncToMySql(pool => upsertMessageMySql(pool, updated));
      return updated;
    }
    return null;
  },
  deleteMessage: (id) => {
    const data = loadDatabase();
    if (!data.messages) return false;
    const lenBefore = data.messages.length;
    data.messages = data.messages.filter(m => m.id !== id);
    saveDatabase();
    syncToMySql(pool => pool.execute('DELETE FROM chat_messages WHERE id = ?', [id]));
    return data.messages.length < lenBefore;
  }
};
