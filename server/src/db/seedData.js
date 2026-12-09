// Initial configuration and clean empty portal seed data (no sample portal records)

export const defaultSettings = {
  id: 1,
  company_name: 'Zyrolix',
  company_email: 'zyrolix26@gmail.com',
  phone_number: '+1 (212) 555-0100',
  company_address: 'Punjai Puliyampatti , Erode',
  working_days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  holidays: [
    { date: '2026-01-01', name: "New Year's Day" },
    { date: '2026-05-25', name: 'Memorial Day' },
    { date: '2026-07-04', name: 'Independence Day' },
    { date: '2026-09-07', name: 'Labor Day' },
    { date: '2026-11-26', name: 'Thanksgiving Day' },
    { date: '2026-12-25', name: 'Christmas Day' }
  ],
  standard_hours_per_day: 8.0,
  timezone: 'America/New_York',
  workday_starts_at: '09:00',
  workday_ends_at: '17:00',
  late_grace_period_mins: 15,
  half_day_min_hours: 4.0,
  allow_manual_attendance: true,
  currency: 'USD',
  currency_symbol: '$',
  payday_type: 'Last working day',
  daily_salary_divisor: 'Working days in month',
  default_ot_multiplier: 1.5,
  sms_provider: 'twilio', // 'twilio' | 'msg91' | 'mock'
  sms_account_sid: '',
  sms_auth_token: '',
  sms_from_phone: '+18005550199',
  sms_msg91_auth_key: '',
  sms_msg91_sender_id: 'WRKTRK',
  sms_msg91_dlt_template_id: '',
  sms_auto_notify_absent: true,
  sms_absent_template: 'Dear {employee_name}, you have been marked absent on {date} for your assigned {shift_name}. Please contact HR if you believe this is incorrect. – WorkTrack',
  sms_auto_notify_shift_reminder: true,
  sms_shift_reminder_template: 'Dear {employee_name}, your shift {shift_name} is scheduled at {start_time}. Please log in to WorkTrack to punch your attendance. – {company_name}',
  sms_shift_checkout_reminder_template: 'Dear {employee_name}, your shift {shift_name} ends at {end_time}. Please log in to WorkTrack to punch check-out. – {company_name}',
  default_paid_leaves_per_year: 18,
  theme_preference: 'dark',
  admin_name: 'HR & Workspace Admin',
  admin_role_title: 'HR & Operations Director',
  admin_email: 'admin@worktrack.co',
  admin_department: 'Executive Administration',
  admin_password: process.env.DEFAULT_ADMIN_PASSWORD || 'admin123'
};

export const defaultShifts = [
  {
    id: 'shift-1',
    name: 'Morning Shift',
    start_time: '06:00',
    end_time: '14:00',
    break_duration_mins: 30,
    working_hours: 8,
    grace_period_mins: 15,
    is_overnight: false,
    weekly_holidays: ['Sat', 'Sun'],
    color: '#0EA5E9',
    description: 'Early morning operations and support team'
  },
  {
    id: 'shift-2',
    name: 'General Shift',
    start_time: '09:00',
    end_time: '18:00',
    break_duration_mins: 60,
    working_hours: 8,
    grace_period_mins: 15,
    is_overnight: false,
    weekly_holidays: ['Sat', 'Sun'],
    color: '#3B82F6',
    description: 'Standard corporate day shift (9 AM – 6 PM)'
  },
  {
    id: 'shift-3',
    name: 'Evening Shift',
    start_time: '14:00',
    end_time: '22:00',
    break_duration_mins: 45,
    working_hours: 8,
    grace_period_mins: 15,
    is_overnight: false,
    weekly_holidays: ['Sat', 'Sun'],
    color: '#8B5CF6',
    description: 'Afternoon to night operational shift (2 PM – 10 PM)'
  },
  {
    id: 'shift-4',
    name: 'Night Shift',
    start_time: '22:00',
    end_time: '06:00',
    break_duration_mins: 60,
    working_hours: 8,
    grace_period_mins: 15,
    is_overnight: true,
    weekly_holidays: ['Sat', 'Sun'],
    color: '#6366F1',
    description: 'Overnight shift spanning across midnight (10 PM – 6 AM)'
  }
];

// Clean portal: no pre-populated sample employees or operational records
export const baseEmployees = [];
export function generateFullEmployeeList() {
  return [];
}

export const defaultAttendance = [];
export const defaultOvertime = [];
export const defaultLeaves = [];
export const defaultPayroll = [];
export const defaultSmsLogs = [];
export const defaultActivities = [];
export const defaultMessages = [];
