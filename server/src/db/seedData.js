// Seed data directly aligned with WorkTrack UI screenshots and specifications

export const defaultSettings = {
  id: 1,
  company_name: 'Acme Technologies',
  company_email: 'people@acme.co',
  phone_number: '+1 (212) 555-0100',
  company_address: '125 Park Avenue, New York, NY 10017',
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
  theme_preference: 'dark'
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

export const baseEmployees = [
  {
    id: 'WT-001',
    full_name: 'Ethan Brooks',
    email: 'ethan@acme.co',
    phone: '+1 (555) 012-3401',
    department: 'Engineering',
    designation: 'Senior developer',
    joining_date: '2023-01-15',
    salary_type: 'monthly',
    monthly_salary: 3200,
    daily_rate: 145.45,
    standard_hours: 8,
    overtime_rate: 28,
    assigned_shift_id: 'shift-2',
    status: 'Active'
  },
  {
    id: 'WT-002',
    full_name: 'Sophie Chen',
    email: 'sophie@acme.co',
    phone: '+1 (555) 012-3402',
    department: 'Product',
    designation: 'Product manager',
    joining_date: '2022-06-10',
    salary_type: 'monthly',
    monthly_salary: 3800,
    daily_rate: 172.73,
    standard_hours: 8,
    overtime_rate: 30,
    assigned_shift_id: 'shift-2',
    status: 'On leave'
  },
  {
    id: 'WT-003',
    full_name: 'Daniel Kim',
    email: 'daniel@acme.co',
    phone: '+1 (555) 012-3403',
    department: 'Engineering',
    designation: 'QA engineer',
    joining_date: '2023-04-01',
    salary_type: 'monthly',
    monthly_salary: 2800,
    daily_rate: 127.27,
    standard_hours: 8,
    overtime_rate: 24,
    assigned_shift_id: 'shift-1',
    status: 'Active'
  },
  {
    id: 'WT-004',
    full_name: 'Maya Patel',
    email: 'maya@acme.co',
    phone: '+1 (555) 012-3404',
    department: 'Design',
    designation: 'Product designer',
    joining_date: '2023-08-20',
    salary_type: 'monthly',
    monthly_salary: 3000,
    daily_rate: 136.36,
    standard_hours: 8,
    overtime_rate: 26,
    assigned_shift_id: 'shift-2',
    status: 'Active'
  },
  {
    id: 'WT-005',
    full_name: 'Noah Williams',
    email: 'noah@acme.co',
    phone: '+1 (555) 012-3405',
    department: 'Operations',
    designation: 'Warehouse associate',
    joining_date: '2024-02-11',
    salary_type: 'daily',
    monthly_salary: 1870,
    daily_rate: 85.00,
    standard_hours: 8,
    overtime_rate: 18,
    assigned_shift_id: 'shift-3',
    status: 'Active'
  },
  {
    id: 'WT-006',
    full_name: 'Olivia Martinez',
    email: 'olivia@acme.co',
    phone: '+1 (555) 012-3406',
    department: 'Finance',
    designation: 'Financial analyst',
    joining_date: '2022-11-05',
    salary_type: 'monthly',
    monthly_salary: 3400,
    daily_rate: 154.55,
    standard_hours: 8,
    overtime_rate: 24,
    assigned_shift_id: 'shift-2',
    status: 'Active'
  },
  {
    id: 'WT-007',
    full_name: 'Liam Wilson',
    email: 'liam@acme.co',
    phone: '+1 (555) 012-3407',
    department: 'Support',
    designation: 'Customer support lead',
    joining_date: '2023-09-15',
    salary_type: 'monthly',
    monthly_salary: 2600,
    daily_rate: 118.18,
    standard_hours: 8,
    overtime_rate: 22,
    assigned_shift_id: 'shift-4',
    status: 'Active'
  },
  {
    id: 'WT-008',
    full_name: 'Ava Johnson',
    email: 'ava@acme.co',
    phone: '+1 (555) 012-3408',
    department: 'Human Resources',
    designation: 'HR specialist',
    joining_date: '2021-08-14',
    salary_type: 'monthly',
    monthly_salary: 2900,
    daily_rate: 131.82,
    standard_hours: 8,
    overtime_rate: 25,
    assigned_shift_id: 'shift-2',
    status: 'Active'
  },
  {
    id: 'WT-009',
    full_name: 'Lucas Miller',
    email: 'lucas@acme.co',
    phone: '+1 (555) 012-3409',
    department: 'Engineering',
    designation: 'DevOps engineer',
    joining_date: '2022-03-10',
    salary_type: 'monthly',
    monthly_salary: 3500,
    daily_rate: 159.09,
    standard_hours: 8,
    overtime_rate: 32,
    assigned_shift_id: 'shift-2',
    status: 'Active'
  },
  {
    id: 'WT-010',
    full_name: 'Emma Garcia',
    email: 'emma@acme.co',
    phone: '+1 (555) 012-3410',
    department: 'Engineering',
    designation: 'Frontend developer',
    joining_date: '2023-10-01',
    salary_type: 'monthly',
    monthly_salary: 3100,
    daily_rate: 140.91,
    standard_hours: 8,
    overtime_rate: 27,
    assigned_shift_id: 'shift-1',
    status: 'Active'
  },
  {
    id: 'WT-011',
    full_name: 'James Anderson',
    email: 'james@acme.co',
    phone: '+1 (555) 012-3411',
    department: 'Operations',
    designation: 'Operations manager',
    joining_date: '2021-04-18',
    salary_type: 'monthly',
    monthly_salary: 3700,
    daily_rate: 168.18,
    standard_hours: 8,
    overtime_rate: 30,
    assigned_shift_id: 'shift-2',
    status: 'Active'
  },
  {
    id: 'WT-012',
    full_name: 'Harper Lee',
    email: 'harper@acme.co',
    phone: '+1 (555) 012-3412',
    department: 'Design',
    designation: 'UI/UX researcher',
    joining_date: '2023-12-05',
    salary_type: 'monthly',
    monthly_salary: 2950,
    daily_rate: 134.09,
    standard_hours: 8,
    overtime_rate: 25,
    assigned_shift_id: 'shift-2',
    status: 'Active'
  },
  {
    id: 'WT-013',
    full_name: 'Benjamin Taylor',
    email: 'benjamin@acme.co',
    phone: '+1 (555) 012-3413',
    department: 'Engineering',
    designation: 'Database administrator',
    joining_date: '2022-09-01',
    salary_type: 'monthly',
    monthly_salary: 3600,
    daily_rate: 163.64,
    standard_hours: 8,
    overtime_rate: 30,
    assigned_shift_id: 'shift-4',
    status: 'Active'
  },
  {
    id: 'WT-014',
    full_name: 'Mia Thomas',
    email: 'mia@acme.co',
    phone: '+1 (555) 012-3414',
    department: 'Product',
    designation: 'Growth specialist',
    joining_date: '2024-01-10',
    salary_type: 'monthly',
    monthly_salary: 2750,
    daily_rate: 125.00,
    standard_hours: 8,
    overtime_rate: 22,
    assigned_shift_id: 'shift-2',
    status: 'Active'
  },
  {
    id: 'WT-015',
    full_name: 'Henry White',
    email: 'henry@acme.co',
    phone: '+1 (555) 012-3415',
    department: 'Operations',
    designation: 'Field technician',
    joining_date: '2024-03-12',
    salary_type: 'daily',
    monthly_salary: 1980,
    daily_rate: 90.00,
    standard_hours: 8,
    overtime_rate: 20,
    assigned_shift_id: 'shift-3',
    status: 'Active'
  },
  {
    id: 'WT-016',
    full_name: 'Charlotte Harris',
    email: 'charlotte@acme.co',
    phone: '+1 (555) 012-3416',
    department: 'Finance',
    designation: 'Accounting assistant',
    joining_date: '2023-07-22',
    salary_type: 'monthly',
    monthly_salary: 2500,
    daily_rate: 113.64,
    standard_hours: 8,
    overtime_rate: 20,
    assigned_shift_id: 'shift-2',
    status: 'Active'
  }
];

// Helper to generate a full set of 128 employees matching screenshot (112 monthly, 16 daily wage)
export function generateFullEmployeeList() {
  const result = [...baseEmployees];
  const firstNames = ['Alexander', 'Isabella', 'William', 'Sophia', 'Mason', 'Evelyn', 'Elijah', 'Abigail', 'Logan', 'Emily', 'Oliver', 'Harper', 'Lucas', 'Amelia', 'Jack', 'Ella', 'Jackson', 'Chloe', 'Levi', 'Victoria', 'David', 'Penelope', 'John', 'Riley', 'Owen', 'Layla', 'Dylan', 'Zoey', 'Luke', 'Nora', 'Gabriel', 'Lily', 'Anthony', 'Eleanor', 'Isaac', 'Hannah', 'Grayson', 'Lillian', 'Leo', 'Addison', 'Julian', 'Aubrey', 'Christopher', 'Ellie', 'Joshua', 'Stella', 'Andrew', 'Natalie', 'Theodore', 'Zoe', 'Caleb', 'Leah', 'Ryan', 'Hazel', 'Asher', 'Violet', 'Nathan', 'Aurora', 'Thomas', 'Savannah', 'Leo', 'Audrey', 'Isaiah', 'Brooklyn', 'Charles', 'Bella', 'Josiah', 'Claire', 'Hudson', 'Skylar', 'Christian', 'Lucy', 'Hunter', 'Paisley', 'Connor', 'Everly', 'Eli', 'Anna', 'Ezra', 'Caroline', 'Aaron', 'Nova', 'Landon', 'Genesis', 'Adrian', 'Emilia', 'Jonathan', 'Kennedy', 'Nolan', 'Samantha', 'Jeremiah', 'Maya', 'Easton', 'Willow', 'Elias', 'Kinsley', 'Colton', 'Naomi', 'Cameron', 'Aaliyah', 'Carson', 'Elena', 'Robert', 'Sarah', 'Angel', 'Ariana', 'Maverick', 'Allison', 'Nicholas', 'Gabriella'];
  const lastNames = ['Smith', 'Johnson', 'Brown', 'Taylor', 'Anderson', 'Thomas', 'Jackson', 'White', 'Harris', 'Martin', 'Thompson', 'Garcia', 'Martinez', 'Robinson', 'Clark', 'Rodriguez', 'Lewis', 'Lee', 'Walker', 'Hall', 'Allen', 'Young', 'Hernandez', 'King', 'Wright', 'Lopez', 'Hill', 'Scott', 'Green', 'Adams', 'Baker', 'Gonzalez', 'Nelson', 'Carter', 'Mitchell', 'Perez', 'Roberts', 'Turner', 'Phillips', 'Campbell', 'Parker', 'Evans', 'Edwards', 'Collins', 'Stewart', 'Sanchez', 'Morris', 'Rogers', 'Reed', 'Cook', 'Morgan', 'Bell', 'Murphy', 'Bailey', 'Rivera', 'Cooper', 'Richardson', 'Cox', 'Howard', 'Ward', 'Torres', 'Peterson', 'Gray', 'Ramirez', 'James', 'Watson', 'Brooks', 'Kelly', 'Sanders', 'Price', 'Bennett', 'Wood', 'Barnes', 'Ross', 'Henderson', 'Coleman', 'Jenkins', 'Perry', 'Powell', 'Long', 'Patterson', 'Hughes', 'Flores', 'Washington', 'Butler', 'Simmons', 'Foster', 'Gonzales', 'Bryant', 'Alexander', 'Russell', 'Griffin', 'Diaz', 'Hayes'];
  const depts = [
    { name: 'Engineering', roles: ['Frontend developer', 'Backend developer', 'Mobile developer', 'DevOps engineer', 'QA tester'] },
    { name: 'Product', roles: ['Product manager', 'Scrum master', 'Technical writer'] },
    { name: 'Design', roles: ['UI designer', 'UX researcher', 'Graphic designer'] },
    { name: 'Operations', roles: ['Logistics coordinator', 'Inventory specialist', 'Warehouse associate'] },
    { name: 'Finance', roles: ['Accountant', 'Billing specialist', 'Financial analyst'] },
    { name: 'Support', roles: ['Support specialist', 'Helpdesk technician'] },
    { name: 'Human Resources', roles: ['HR coordinator', 'Recruiter', 'People operations'] }
  ];

  // We have 16 base employees. Add 112 more to reach 128 total.
  // We want 112 monthly, 16 daily wage overall.
  // Base has 2 daily wage (Noah Williams WT-005, Henry White WT-015), 14 monthly.
  // So we need 14 more daily wage and 98 more monthly.
  let dailyCountNeeded = 14;
  for (let i = 17; i <= 128; i++) {
    const padId = String(i).padStart(3, '0');
    const fName = firstNames[(i * 3) % firstNames.length];
    const lName = lastNames[(i * 7) % lastNames.length];
    const deptObj = depts[i % depts.length];
    const role = deptObj.roles[i % deptObj.roles.length];
    const isDaily = dailyCountNeeded > 0 && (i % 7 === 0 || dailyCountNeeded >= (129 - i));
    if (isDaily) dailyCountNeeded--;

    const salaryType = isDaily ? 'daily' : 'monthly';
    const monthlySalary = isDaily ? 0 : 2400 + ((i * 73) % 2000);
    const dailyRate = isDaily ? 80 + ((i * 5) % 30) : Number((monthlySalary / 22).toFixed(2));
    const otRate = isDaily ? Number((dailyRate / 8 * 1.5).toFixed(2)) : Number((monthlySalary / 22 / 8 * 1.5).toFixed(2));
    
    // Shifts distribution
    const shiftId = (i % 5 === 0) ? 'shift-4' : (i % 4 === 0) ? 'shift-3' : (i % 3 === 0) ? 'shift-1' : 'shift-2';
    const status = (i === 22 || i === 45 || i === 89) ? 'On leave' : 'Active';

    result.push({
      id: `WT-${padId}`,
      full_name: `${fName} ${lName}`,
      email: `${fName.toLowerCase()}.${lName.toLowerCase()}@acme.co`,
      phone: `+1 (555) 012-${String(3400 + i).slice(-4)}`,
      department: deptObj.name,
      designation: role,
      joining_date: `2023-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
      salary_type: salaryType,
      monthly_salary: monthlySalary,
      daily_rate: dailyRate,
      standard_hours: 8,
      overtime_rate: otRate,
      assigned_shift_id: shiftId,
      allocated_paid_leaves: 18,
      status: status
    });
  }
  return result;
}

export const defaultAttendance = [
  {
    id: 'att-001',
    employee_id: 'WT-001',
    date: '2026-11-13',
    shift_id: 'shift-2',
    check_in: '09:00 AM',
    check_out: '06:30 PM',
    total_hours: 9.5,
    regular_hours: 8.0,
    overtime_hours: 1.5,
    status: 'Present',
    late_minutes: 0,
    is_manual: false,
    notes: 'Regular on-time punch'
  },
  {
    id: 'att-002',
    employee_id: 'WT-002',
    date: '2026-11-13',
    shift_id: 'shift-2',
    check_in: null,
    check_out: null,
    total_hours: 0,
    regular_hours: 0,
    overtime_hours: 0,
    status: 'Leave',
    late_minutes: 0,
    is_manual: false,
    notes: 'Approved medical leave'
  },
  {
    id: 'att-003',
    employee_id: 'WT-003',
    date: '2026-11-13',
    shift_id: 'shift-1',
    check_in: '09:22 AM',
    check_out: '07:22 PM',
    total_hours: 10.0,
    regular_hours: 8.0,
    overtime_hours: 2.0,
    status: 'Present',
    late_minutes: 22,
    is_manual: false,
    notes: 'Traffic delay - 22 min late arrival'
  },
  {
    id: 'att-004',
    employee_id: 'WT-004',
    date: '2026-11-13',
    shift_id: 'shift-2',
    check_in: '09:00 AM',
    check_out: '01:00 PM',
    total_hours: 4.0,
    regular_hours: 4.0,
    overtime_hours: 0,
    status: 'Half-day',
    late_minutes: 0,
    is_manual: false,
    notes: 'Approved half day afternoon off'
  },
  {
    id: 'att-005',
    employee_id: 'WT-005',
    date: '2026-11-13',
    shift_id: 'shift-3',
    check_in: null,
    check_out: null,
    total_hours: 0,
    regular_hours: 0,
    overtime_hours: 0,
    status: 'Absent',
    late_minutes: 0,
    is_manual: false,
    notes: 'Unexcused absence'
  },
  {
    id: 'att-006',
    employee_id: 'WT-006',
    date: '2026-11-13',
    shift_id: 'shift-2',
    check_in: '08:55 AM',
    check_out: '05:30 PM',
    total_hours: 8.58,
    regular_hours: 8.0,
    overtime_hours: 0.58,
    status: 'Present',
    late_minutes: 0,
    is_manual: false,
    notes: ''
  },
  {
    id: 'att-007',
    employee_id: 'WT-007',
    date: '2026-11-13',
    shift_id: 'shift-4',
    check_in: '10:00 PM',
    check_out: '06:00 AM',
    total_hours: 8.0,
    regular_hours: 8.0,
    overtime_hours: 0,
    status: 'Present',
    late_minutes: 0,
    is_manual: false,
    notes: 'Completed full night shift'
  },
  {
    id: 'att-008',
    employee_id: 'WT-008',
    date: '2026-11-13',
    shift_id: 'shift-2',
    check_in: '09:18 AM',
    check_out: '05:45 PM',
    total_hours: 8.45,
    regular_hours: 8.0,
    overtime_hours: 0.45,
    status: 'Present',
    late_minutes: 18,
    is_manual: false,
    notes: 'Late arrival - train delays'
  }
];

export const defaultOvertime = [
  {
    id: 'ot-001',
    employee_id: 'WT-003',
    date: '2026-11-12',
    regular_hours: 8.0,
    actual_hours: 10.5,
    ot_hours: 2.5,
    ot_rate: 24.0,
    payment: 60.0,
    status: 'Pending',
    notes: 'Extended regression testing for Sprint 42 deployment'
  },
  {
    id: 'ot-002',
    employee_id: 'WT-001',
    date: '2026-11-12',
    regular_hours: 8.0,
    actual_hours: 10.0,
    ot_hours: 2.0,
    ot_rate: 28.0,
    payment: 56.0,
    status: 'Pending',
    notes: 'Production incident resolution after hours'
  },
  {
    id: 'ot-003',
    employee_id: 'WT-006',
    date: '2026-11-11',
    regular_hours: 8.0,
    actual_hours: 11.0,
    ot_hours: 3.0,
    ot_rate: 24.0,
    payment: 72.0,
    status: 'Approved',
    approved_by: 'Alex Morgan',
    notes: 'Month-end financial ledger reconciliation'
  },
  {
    id: 'ot-004',
    employee_id: 'WT-007',
    date: '2026-11-11',
    regular_hours: 8.0,
    actual_hours: 9.5,
    ot_hours: 1.5,
    ot_rate: 22.0,
    payment: 33.0,
    status: 'Approved',
    approved_by: 'Alex Morgan',
    notes: 'Covered surge in customer escalation tickets'
  },
  {
    id: 'ot-005',
    employee_id: 'WT-005',
    date: '2026-11-10',
    regular_hours: 8.0,
    actual_hours: 10.0,
    ot_hours: 2.0,
    ot_rate: 18.0,
    payment: 36.0,
    status: 'Rejected',
    approved_by: 'Alex Morgan',
    notes: 'Overtime not pre-authorized by warehouse manager'
  }
];

export const defaultLeaves = [
  {
    id: 'leave-001',
    employee_id: 'WT-002',
    leave_type: 'Annual leave',
    start_date: '2026-11-16',
    end_date: '2026-11-17',
    days_count: 2,
    is_paid: true,
    reason: 'Family commitment',
    status: 'Pending',
    reviewed_by: null
  },
  {
    id: 'leave-002',
    employee_id: 'WT-001',
    leave_type: 'Sick leave',
    start_date: '2026-11-16',
    end_date: '2026-11-16',
    days_count: 1,
    is_paid: true,
    reason: 'Medical appointment',
    status: 'Pending',
    reviewed_by: null
  },
  {
    id: 'leave-003',
    employee_id: 'WT-004',
    leave_type: 'Annual leave',
    start_date: '2026-11-19',
    end_date: '2026-11-20',
    days_count: 2,
    is_paid: true,
    reason: 'Personal travel',
    status: 'Approved',
    reviewed_by: 'Alex Morgan'
  },
  {
    id: 'leave-004',
    employee_id: 'WT-006',
    leave_type: 'Casual leave',
    start_date: '2026-11-12',
    end_date: '2026-11-13',
    days_count: 2,
    is_paid: true,
    reason: 'Personal matters',
    status: 'Approved',
    reviewed_by: 'Alex Morgan'
  },
  {
    id: 'leave-005',
    employee_id: 'WT-007',
    leave_type: 'Unpaid leave',
    start_date: '2026-11-18',
    end_date: '2026-11-18',
    days_count: 1,
    is_paid: false,
    reason: 'Personal commitment',
    status: 'Declined',
    reviewed_by: 'Alex Morgan'
  }
];

export const defaultPayroll = [
  {
    id: 'pay-001',
    month_year: '2026-10',
    employee_id: 'WT-001',
    salary_type: 'monthly',
    basic_pay: 3200.0,
    per_day_rate: 145.45,
    working_days_in_month: 22,
    present_days: 21,
    paid_leaves: 1,
    unpaid_leaves: 0,
    ot_hours: 8.0,
    ot_pay: 224.0,
    bonus: 150.0,
    deductions: 100.0,
    net_salary: 3474.0,
    status: 'Processed',
    payment_date: '2026-10-31',
    payslip_number: 'PAY-202610-001'
  },
  {
    id: 'pay-002',
    month_year: '2026-10',
    employee_id: 'WT-002',
    salary_type: 'monthly',
    basic_pay: 3800.0,
    per_day_rate: 172.73,
    working_days_in_month: 22,
    present_days: 20,
    paid_leaves: 1,
    unpaid_leaves: 1,
    ot_hours: 0.0,
    ot_pay: 0.0,
    bonus: 200.0,
    deductions: 172.73,
    net_salary: 3827.27,
    status: 'Processed',
    payment_date: '2026-10-31',
    payslip_number: 'PAY-202610-002'
  },
  {
    id: 'pay-003',
    month_year: '2026-10',
    employee_id: 'WT-003',
    salary_type: 'monthly',
    basic_pay: 2800.0,
    per_day_rate: 127.27,
    working_days_in_month: 22,
    present_days: 21,
    paid_leaves: 1,
    unpaid_leaves: 0,
    ot_hours: 7.0,
    ot_pay: 168.0,
    bonus: 100.0,
    deductions: 80.0,
    net_salary: 2988.0,
    status: 'Processed',
    payment_date: '2026-10-31',
    payslip_number: 'PAY-202610-003'
  },
  {
    id: 'pay-004',
    month_year: '2026-10',
    employee_id: 'WT-004',
    salary_type: 'monthly',
    basic_pay: 3000.0,
    per_day_rate: 136.36,
    working_days_in_month: 22,
    present_days: 22,
    paid_leaves: 0,
    unpaid_leaves: 0,
    ot_hours: 4.0,
    ot_pay: 100.0,
    bonus: 100.0,
    deductions: 0.0,
    net_salary: 3200.0,
    status: 'Processed',
    payment_date: '2026-10-31',
    payslip_number: 'PAY-202610-004'
  },
  {
    id: 'pay-005',
    month_year: '2026-10',
    employee_id: 'WT-005',
    salary_type: 'daily',
    basic_pay: 1785.0,
    per_day_rate: 85.0,
    working_days_in_month: 22,
    present_days: 20,
    paid_leaves: 1,
    unpaid_leaves: 1,
    ot_hours: 4.0,
    ot_pay: 72.0,
    bonus: 50.0,
    deductions: 25.0,
    net_salary: 1882.0,
    status: 'Processed',
    payment_date: '2026-10-31',
    payslip_number: 'PAY-202610-005'
  }
];

export const defaultSmsLogs = [
  {
    id: 'sms-001',
    employee_id: 'WT-005',
    phone: '+1 (555) 012-3405',
    message_type: 'absence_alert',
    date_for: '2026-11-13',
    message_body: 'Dear Noah Williams, you have been marked absent on 13-11-2026 for your assigned Evening Shift. Please contact HR if you believe this is incorrect. – WorkTrack',
    status: 'Sent',
    error_message: null,
    gateway_response: 'Twilio SID: SM9a24c100f93bf145c8b211 (Delivered)',
    sent_at: '2026-11-13T14:45:00Z'
  },
  {
    id: 'sms-002',
    employee_id: 'WT-003',
    phone: '+1 (555) 012-3403',
    message_type: 'late_alert',
    date_for: '2026-11-13',
    message_body: 'Dear Daniel Kim, you were marked late (22 minutes) for your Morning Shift on 13-11-2026. – WorkTrack',
    status: 'Sent',
    error_message: null,
    gateway_response: 'Twilio SID: SM8c12e88a09bc29813d100 (Delivered)',
    sent_at: '2026-11-13T09:30:00Z'
  },
  {
    id: 'sms-003',
    employee_id: 'WT-011',
    phone: '+1 (555) 012-3411',
    message_type: 'manual',
    date_for: '2026-11-12',
    message_body: 'WorkTrack Alert: Tomorrow shift schedule for Operations team begins promptly at 09:00 AM.',
    status: 'Sent',
    error_message: null,
    gateway_response: 'Twilio SID: SM74a2e0321c7fae120bc91 (Delivered)',
    sent_at: '2026-11-12T17:00:00Z'
  }
];

export const defaultActivities = [
  {
    id: 'act-001',
    title: 'Payroll generated for October 2026',
    description: '128 employees processed totaling $284,580.00 net payout',
    type: 'payroll',
    created_at: '2026-10-31T18:00:00Z'
  },
  {
    id: 'act-002',
    title: 'Absence SMS sent to Noah Williams',
    description: 'Automated notification sent via Twilio for shift-3',
    type: 'sms',
    created_at: '2026-11-13T14:45:00Z'
  },
  {
    id: 'act-003',
    title: 'Overtime approved for Olivia Martinez',
    description: '3.0 hours approved for financial reconciliation ($72.00)',
    type: 'overtime',
    created_at: '2026-11-11T16:30:00Z'
  },
  {
    id: 'act-004',
    title: 'Leave request approved for Maya Patel',
    description: 'Annual leave from 19 Nov 2026 to 20 Nov 2026',
    type: 'leave',
    created_at: '2026-11-10T11:15:00Z'
  },
  {
    id: 'act-005',
    title: 'New employee Ethan Brooks added',
    description: 'WT-001 assigned to General Shift in Engineering',
    type: 'employee',
    created_at: '2026-10-15T09:00:00Z'
  }
];

export const defaultMessages = [
  {
    id: 'msg-seed-001',
    type: 'common', // 'common' | 'private'
    category: 'work_assignment', // 'general' | 'work_assignment' | 'doubt'
    company_id: 'comp-acme-default',
    sender_id: 'admin-01',
    sender_name: 'HR & Workspace Admin',
    sender_role: 'admin',
    receiver_id: null,
    receiver_name: null,
    content: 'Please prepare the attendance reconciliation and late arrival review for the operations audit before Friday.',
    task_title: 'Q4 Attendance Reconciliation & Late Review',
    priority: 'High',
    assigned_to: 'WT-001',
    assigned_to_name: 'Ethan Brooks',
    task_status: 'In Progress', // 'Pending' | 'In Progress' | 'Completed'
    created_at: '2026-11-18T10:30:00Z'
  },
  {
    id: 'msg-seed-002',
    type: 'common',
    category: 'doubt',
    company_id: 'comp-acme-default',
    sender_id: 'WT-002',
    sender_name: 'Sophie Chen',
    sender_role: 'employee',
    receiver_id: null,
    receiver_name: null,
    content: 'Quick question: If our shift falls on a scheduled holiday, does overtime kick in automatically at 1.5x or do we need manual supervisor sign-off?',
    doubt_topic: 'Holiday Shift Overtime Calculation',
    is_resolved: true,
    resolution: 'HR & Workspace Admin: Holiday overtime is automatically computed at 1.5x multiplier in the payroll engine once punch-out is recorded.',
    created_at: '2026-11-18T11:15:00Z'
  },
  {
    id: 'msg-seed-003',
    type: 'common',
    category: 'general',
    company_id: 'comp-acme-default',
    sender_id: 'WT-037',
    sender_name: 'Isabella Wood',
    sender_role: 'employee',
    receiver_id: null,
    receiver_name: null,
    content: 'Good morning everyone! The updated morning shift roster has been finalized and visible on the portal.',
    created_at: '2026-11-19T09:00:00Z'
  },
  {
    id: 'msg-seed-004',
    type: 'private',
    category: 'work_assignment',
    company_id: 'comp-acme-default',
    sender_id: 'admin-01',
    sender_name: 'HR & Workspace Admin',
    sender_role: 'admin',
    receiver_id: 'WT-037',
    receiver_name: 'Isabella Wood',
    content: 'Isabella, please review and verify the pending overtime requests submitted by the operations team.',
    task_title: 'Verify Operations Overtime Logs',
    priority: 'Urgent',
    assigned_to: 'WT-037',
    assigned_to_name: 'Isabella Wood',
    task_status: 'Pending',
    created_at: '2026-11-19T09:45:00Z'
  },
  {
    id: 'msg-seed-005',
    type: 'private',
    category: 'doubt',
    company_id: 'comp-acme-default',
    sender_id: 'WT-037',
    sender_name: 'Isabella Wood',
    sender_role: 'employee',
    receiver_id: 'admin-01',
    receiver_name: 'HR & Workspace Admin',
    content: 'Hi Admin, regarding the overtime verification: Should I approve records where check-out was delayed by less than 20 minutes?',
    doubt_topic: 'Overtime Threshold Verification Rule',
    is_resolved: false,
    resolution: null,
    created_at: '2026-11-19T10:15:00Z'
  }
];
