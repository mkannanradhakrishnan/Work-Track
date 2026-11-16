-- ============================================================================
-- WorkTrack: Employee Attendance & Salary Management System
-- Supabase PostgreSQL Schema
-- ============================================================================

-- Enable UUID extension if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. SETTINGS / COMPANY PROFILE
CREATE TABLE IF NOT EXISTS company_settings (
    id INT PRIMARY KEY DEFAULT 1,
    company_name VARCHAR(255) NOT NULL DEFAULT 'Acme Technologies',
    company_email VARCHAR(255) NOT NULL DEFAULT 'people@acme.co',
    phone_number VARCHAR(50) DEFAULT '+1 (212) 555-0100',
    company_address TEXT DEFAULT '125 Park Avenue, New York, NY 10017',
    working_days JSONB DEFAULT '["Mon", "Tue", "Wed", "Thu", "Fri"]'::jsonb,
    standard_hours_per_day NUMERIC(4, 2) DEFAULT 8.00,
    timezone VARCHAR(100) DEFAULT 'America/New_York',
    workday_starts_at TIME DEFAULT '09:00:00',
    workday_ends_at TIME DEFAULT '17:00:00',
    late_grace_period_mins INT DEFAULT 15,
    half_day_min_hours NUMERIC(4, 2) DEFAULT 4.00,
    allow_manual_attendance BOOLEAN DEFAULT TRUE,
    currency VARCHAR(10) DEFAULT 'USD',
    payday_type VARCHAR(50) DEFAULT 'last_working_day',
    daily_salary_divisor VARCHAR(50) DEFAULT 'working_days',
    default_ot_multiplier NUMERIC(4, 2) DEFAULT 1.50,
    sms_provider VARCHAR(50) DEFAULT 'twilio',
    sms_account_sid VARCHAR(255) DEFAULT '',
    sms_auth_token VARCHAR(255) DEFAULT '',
    sms_from_phone VARCHAR(50) DEFAULT '',
    sms_msg91_auth_key VARCHAR(255) DEFAULT '',
    sms_msg91_sender_id VARCHAR(50) DEFAULT '',
    sms_msg91_dlt_template_id VARCHAR(100) DEFAULT '',
    sms_auto_notify_absent BOOLEAN DEFAULT TRUE,
    sms_absent_template TEXT DEFAULT 'Dear {employee_name}, you have been marked absent on {date} for your assigned {shift_name}. Please contact HR if you believe this is incorrect. – WorkTrack',
    theme_preference VARCHAR(20) DEFAULT 'dark',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. SHIFTS
CREATE TABLE IF NOT EXISTS shifts (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    break_duration_mins INT DEFAULT 60,
    working_hours NUMERIC(4, 2) DEFAULT 8.00,
    grace_period_mins INT DEFAULT 15,
    is_overnight BOOLEAN DEFAULT FALSE,
    weekly_holidays JSONB DEFAULT '["Sat", "Sun"]'::jsonb,
    color VARCHAR(30) DEFAULT '#3B82F6',
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. EMPLOYEES
CREATE TABLE IF NOT EXISTS employees (
    id VARCHAR(50) PRIMARY KEY, -- e.g. WT-001
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    phone VARCHAR(50),
    department VARCHAR(100) NOT NULL,
    designation VARCHAR(100) NOT NULL,
    joining_date DATE NOT NULL,
    salary_type VARCHAR(20) NOT NULL CHECK (salary_type IN ('monthly', 'daily')),
    monthly_salary NUMERIC(12, 2) DEFAULT 0.00,
    daily_rate NUMERIC(10, 2) DEFAULT 0.00,
    standard_hours NUMERIC(4, 2) DEFAULT 8.00,
    overtime_rate NUMERIC(10, 2) DEFAULT 0.00,
    assigned_shift_id VARCHAR(50) REFERENCES shifts(id) ON DELETE SET NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'On leave', 'Inactive')),
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. ATTENDANCE
CREATE TABLE IF NOT EXISTS attendance (
    id VARCHAR(50) PRIMARY KEY,
    employee_id VARCHAR(50) NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    shift_id VARCHAR(50) REFERENCES shifts(id) ON DELETE SET NULL,
    check_in TIME,
    check_out TIME,
    total_hours NUMERIC(5, 2) DEFAULT 0.00,
    regular_hours NUMERIC(5, 2) DEFAULT 0.00,
    overtime_hours NUMERIC(5, 2) DEFAULT 0.00,
    status VARCHAR(30) NOT NULL CHECK (status IN ('Present', 'Absent', 'Half-day', 'Leave', 'Late Entry')),
    late_minutes INT DEFAULT 0,
    is_manual BOOLEAN DEFAULT FALSE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT unique_employee_date UNIQUE (employee_id, date)
);

-- 5. OVERTIME RECORDS
CREATE TABLE IF NOT EXISTS overtime_records (
    id VARCHAR(50) PRIMARY KEY,
    employee_id VARCHAR(50) NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    regular_hours NUMERIC(5, 2) DEFAULT 8.00,
    actual_hours NUMERIC(5, 2) DEFAULT 0.00,
    ot_hours NUMERIC(5, 2) DEFAULT 0.00,
    ot_rate NUMERIC(10, 2) DEFAULT 0.00,
    payment NUMERIC(10, 2) DEFAULT 0.00,
    status VARCHAR(30) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
    notes TEXT,
    approved_by VARCHAR(100),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT unique_ot_employee_date UNIQUE (employee_id, date)
);

-- 6. LEAVE REQUESTS
CREATE TABLE IF NOT EXISTS leave_requests (
    id VARCHAR(50) PRIMARY KEY,
    employee_id VARCHAR(50) NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    leave_type VARCHAR(50) NOT NULL CHECK (leave_type IN ('Annual leave', 'Sick leave', 'Casual leave', 'Unpaid leave')),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    days_count INT NOT NULL DEFAULT 1,
    is_paid BOOLEAN DEFAULT TRUE,
    reason TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Declined')),
    reviewed_by VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. PAYROLL RECORDS
CREATE TABLE IF NOT EXISTS payroll_records (
    id VARCHAR(50) PRIMARY KEY,
    month_year VARCHAR(10) NOT NULL, -- e.g. '2026-10'
    employee_id VARCHAR(50) NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    salary_type VARCHAR(20) NOT NULL,
    basic_pay NUMERIC(12, 2) NOT NULL,
    per_day_rate NUMERIC(10, 2) NOT NULL,
    working_days_in_month INT DEFAULT 22,
    present_days INT DEFAULT 0,
    paid_leaves INT DEFAULT 0,
    unpaid_leaves INT DEFAULT 0,
    ot_hours NUMERIC(6, 2) DEFAULT 0.00,
    ot_pay NUMERIC(10, 2) DEFAULT 0.00,
    bonus NUMERIC(10, 2) DEFAULT 0.00,
    deductions NUMERIC(10, 2) DEFAULT 0.00,
    net_salary NUMERIC(12, 2) NOT NULL,
    status VARCHAR(30) DEFAULT 'Processed' CHECK (status IN ('Draft', 'Processed', 'Paid')),
    payment_date DATE,
    payslip_number VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT unique_payroll_employee_month UNIQUE (employee_id, month_year)
);

-- 8. SMS NOTIFICATION LOGS
CREATE TABLE IF NOT EXISTS sms_logs (
    id VARCHAR(50) PRIMARY KEY,
    employee_id VARCHAR(50) NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    phone VARCHAR(50) NOT NULL,
    message_type VARCHAR(50) DEFAULT 'absence_alert',
    date_for DATE NOT NULL,
    message_body TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Sent', 'Failed', 'Pending')),
    error_message TEXT,
    gateway_response TEXT,
    sent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. ACTIVITIES
CREATE TABLE IF NOT EXISTS activities (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    type VARCHAR(50) DEFAULT 'general',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
CREATE INDEX IF NOT EXISTS idx_attendance_employee ON attendance(employee_id);
CREATE INDEX IF NOT EXISTS idx_overtime_date ON overtime_records(date);
CREATE INDEX IF NOT EXISTS idx_payroll_month ON payroll_records(month_year);
CREATE INDEX IF NOT EXISTS idx_sms_logs_date ON sms_logs(date_for);
