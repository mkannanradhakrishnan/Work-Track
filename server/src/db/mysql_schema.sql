-- ============================================================================
-- WorkTrack: Employee Attendance & Salary Management System
-- MySQL 8.0+ / MariaDB Relational Database Schema
-- ============================================================================

CREATE DATABASE IF NOT EXISTS worktrack_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE worktrack_db;

-- 1. COMPANY PORTALS (Multi-Tenant Workspaces)
CREATE TABLE IF NOT EXISTS companies (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. SETTINGS / COMPANY PROFILE
CREATE TABLE IF NOT EXISTS company_settings (
    id INT PRIMARY KEY DEFAULT 1,
    company_name VARCHAR(255) NOT NULL DEFAULT 'Acme Technologies',
    company_email VARCHAR(255) NOT NULL DEFAULT 'people@acme.co',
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. EMPLOYERS / ADMINS
CREATE TABLE IF NOT EXISTS employers (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. SHIFTS
CREATE TABLE IF NOT EXISTS shifts (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. EMPLOYEES
CREATE TABLE IF NOT EXISTS employees (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. ATTENDANCE
CREATE TABLE IF NOT EXISTS attendance (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. OVERTIME RECORDS
CREATE TABLE IF NOT EXISTS overtime_records (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. LEAVE REQUESTS
CREATE TABLE IF NOT EXISTS leave_requests (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. PAYROLL RECORDS
CREATE TABLE IF NOT EXISTS payroll_records (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. SMS NOTIFICATION LOGS
CREATE TABLE IF NOT EXISTS sms_logs (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. ACTIVITIES
CREATE TABLE IF NOT EXISTS activities (
    id VARCHAR(64) PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    type VARCHAR(50) DEFAULT 'general',
    created_at VARCHAR(64)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. TEAM CHAT MESSAGES (Common Feed & Private DMs)
CREATE TABLE IF NOT EXISTS chat_messages (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
