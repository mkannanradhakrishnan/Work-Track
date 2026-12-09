# WorkTrack – Employee Attendance & Salary Management System

WorkTrack is a full-featured, enterprise-grade Employee Attendance, Shift Scheduling, Overtime, and Payroll Management System built with **React.js, Vite, Tailwind CSS, Node.js, Express, and MySQL**.

The visual interface is built directly from the provided design screenshots, with **Dark Mode as the default theme** and an intuitive Dark/Light mode switch in Settings.

---

## 🚀 Key Features & Modules

### 1. Dashboard
- **Real-Time Workforce Metrics**: Total employees (128), Present today (112), Absent today (8), On leave (8), Monthly payroll ($284,580), and Overtime hours (186.5 h).
- **Interactive Stacked Chart**: Attendance breakdown (Present, On leave, Absent) across workdays.
- **Spending Trend Visualizer**: 6-month payroll expenditure chart with budget ceiling comparisons.
- **Recent Activities & Attention Inbox**: Direct shortcuts to pending leave approvals, overtime authorizations, and unexcused absence alerts.

### 2. Employee Management
- Complete profile directory with **search, department filter, and status filter**.
- **Fields**: Employee ID, full name, email, phone, department, designation, joining date, salary type (`monthly` or `daily`), salary rate, standard working hours, overtime hourly rate, assigned shift, and status.
- **Actions**: Add new employee form, edit profile modal, view full details modal, and delete records.
- **Exporting**: One-click Excel (.xlsx) employee directory export.

### 3. Attendance & Late Entry Tracking
- Check-in, check-out, working hours, regular hours, overtime hours, and attendance statuses: `Present`, `Absent`, `Half-day`, `Leave`, and `Late Entry`.
- **Automatic Shift & Grace Calculation**: Compares arrival time against assigned shift start time and configured grace period (e.g. 15 minutes). Calculates late minutes and flags records accordingly.
- **Manual Attendance Entry & Admin Corrections**: Allows admins to log missed punches with reason notes.
- **List View & Calendar View**: Switch between table view and monthly calendar overview.

### 4. Shift Scheduling & Overnight Shifts
- Configurable shift templates:
  - **Morning Shift**: 06:00 – 14:00 (8h, 30m break, 15m grace)
  - **General Shift**: 09:00 – 18:00 (8h, 60m break, 15m grace)
  - **Evening Shift**: 14:00 – 22:00 (8h, 45m break, 15m grace)
  - **Night Shift (Overnight)**: 22:00 – 06:00 (8h crossing midnight, 60m break, 15m grace)
- Support for overnight calculations across midnight boundaries, weekly holidays, and team assignments.

### 5. Overtime Management
- Overtime automatically calculated when working hours exceed standard shift hours.
- Stores regular hours, actual hours, OT hours, OT rate per hour, and calculated payment.
- **Approval Workflow**: Admins can approve or reject overtime requests with an audit trail.

### 6. Automated SMS Notification System
- **Absent Notification Workflow**:
  1. Employee is assigned a shift.
  2. Employee does not punch in within shift start time + grace period.
  3. Employee is marked Absent.
  4. Backend automatically triggers an SMS notification to the employee.
  5. Absence alert is recorded in the SMS logs.
- **Duplicate Message Prevention**: The backend checks for existing absence notifications for the employee and date, preventing accidental spam.
- **Gateway Integration**: Ready for **Twilio** or **MSG91** (with Indian DLT template compatibility) plus built-in simulation mode.
- **SMS History Log**: Displays Sent, Failed, and Pending messages with timestamps and gateway response IDs.

### 7. Payroll & Downloadable PDF Payslips
- Supports both **Monthly Salary** and **Daily Wage** employees.
- **Calculation Formulas**:
  - `Net Salary = Basic Salary + OT Payment + Bonus - Deductions`
  - Daily wage basic salary: `Salary Per Day × Paid Working Days`
  - Monthly basic salary: Based on monthly salary minus unpaid absence deductions (`unpaid_days × (monthly_salary / 22)`)
  - OT Payment: `Approved OT Hours × OT Hourly Rate`
- **Instant Payroll Generation**: Recalculates working days, overtime, leaves, and bonuses for all employees in a single click.
- **PDF Payslips**: Downloadable and printable payslips with corporate branding, tax breakdown, and itemized earnings.

### 8. Leave Management
- Leave applications on behalf of employees: `Annual leave`, `Sick leave`, `Casual leave`, `Unpaid leave`.
- Review approvals/rejections with real-time sync into payroll calculations.

### 9. Reports & Analytics
- Attendance trend curve and departmental attendance comparisons.
- Employee-wise performance, overtime, and compensation tables.
- **Exporting**: Download full reports in both **PDF** and **Excel (.xlsx)** formats.

### 10. Settings & Theme Customization
- Company profile (Name, email, phone, physical address for payslips).
- Working schedule (Working days selector, timezone, workday hours).
- Attendance rules (Grace period, half-day minimum threshold, manual entry permissions).
- Payroll settings (Currency, payday type, daily divisor, OT multiplier).
- Dark / Light Theme toggle with **Dark Mode as the default**.

---

## 🛠 Technology Stack

- **Frontend**: React 18, Vite 6, Tailwind CSS v3, Lucide React, jsPDF, jsPDF-AutoTable, XLSX
- **Backend**: Node.js, Express.js, CORS, Dotenv, `mysql2`
- **Database**:
  - External **MySQL** relational backend via `mysql2/promise` connection pool and [`server/src/db/mysql_schema.sql`](file:///server/src/db/mysql_schema.sql) (auto-creates database/tables on startup, with local JSON fallback when offline).

---

## 📦 How to Run

### Option 1: Unified Production Server (Recommended)
This runs the Express server on port 5000, serving both the REST API and the pre-built React frontend:

```bash
npm start
```
Open **`http://localhost:5000`** in your browser.

### Option 2: Development Mode (Hot Reloading)

1. **Start Backend Server**:
   ```bash
   cd server
   npm run dev
   ```
   Server runs on `http://localhost:5000`.

2. **Start Frontend Dev Server**:
   ```bash
   cd client
   npm run dev
   ```
   Vite runs on `http://localhost:5173` with proxy configured to port 5000.

---

## 🗄 Connecting MySQL Database

1. Ensure **MySQL Server** (or MariaDB / XAMPP) is running locally or remotely.
2. Copy `server/.env.example` to `server/.env` and set your MySQL credentials:
   ```env
   MYSQL_HOST=127.0.0.1
   MYSQL_PORT=3306
   MYSQL_USER=root
   MYSQL_PASSWORD=your_mysql_password
   MYSQL_DATABASE=worktrack_db
   ```
3. (Optional) You can inspect or manually run [`server/src/db/mysql_schema.sql`](file:///server/src/db/mysql_schema.sql) in MySQL Workbench / CLI, though the external Express backend automatically creates the database, all 12 relational tables, and initial seed records on startup.
4. Restart the server with `npm start`.

---

## 📱 SMS Gateway Configuration (Twilio / MSG91)

Configure keys in `Settings` in the web application or in `server/.env`:
```env
# Twilio
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_FROM_PHONE=+18005550199

# MSG91
MSG91_AUTH_KEY=your_auth_key
MSG91_SENDER_ID=WRKTRK
MSG91_DLT_TE_ID=your_dlt_template_id
```
If credentials are not yet entered, WorkTrack runs in **Simulated Gateway Mode**, logging real message dispatches without incurring costs.
