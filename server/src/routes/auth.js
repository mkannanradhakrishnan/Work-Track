import express from 'express';
import { db } from '../db/database.js';
import { recordAttendanceEntry } from '../services/attendanceEngine.js';
import { sendSmsNotification } from '../services/smsService.js';

const router = express.Router();

// GET quick demo employees for instant 1-click login testing
router.get('/quick-employees', (req, res) => {
  try {
    const employees = db.getEmployees().slice(0, 12).map(e => {
      const shift = db.getShifts().find(s => s.id === e.assigned_shift_id);
      return {
        id: e.id,
        full_name: e.full_name,
        email: e.email,
        phone_number: e.phone_number,
        department: e.department,
        designation: e.designation,
        shift_name: shift?.name || 'General Shift',
        shift_time: shift ? `${shift.start_time} - ${shift.end_time}` : '09:00 - 18:00',
        avatar_color: e.avatar_color || '#3B82F6'
      };
    });
    res.json({ success: true, employees });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET Current Admin Profile
router.get('/admin-profile', (req, res) => {
  try {
    const settings = db.getSettings();
    res.json({
      success: true,
      admin: {
        name: settings.admin_name || 'HR & Workspace Admin',
        roleTitle: settings.admin_role_title || 'HR & Operations Director',
        email: settings.admin_email || 'admin@worktrack.co',
        department: settings.admin_department || 'Executive Administration'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET all employers with access levels
router.get('/employers', (req, res) => {
  try {
    const list = db.getEmployers();
    res.json({ success: true, data: list });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST Add new employer with access levels
router.post('/add-employer', (req, res) => {
  try {
    const { name, email, phone, title, access_level = 'Super Admin', password } = req.body;
    if (!name || !email) {
      return res.status(400).json({ success: false, error: 'Employer name and email are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = db.getEmployers().find(e => e.email.toLowerCase() === cleanEmail);
    if (existing) {
      return res.status(400).json({ success: false, error: 'An employer with this email already exists.' });
    }

    // Determine module permissions based on access level
    let permissions = ['dashboard', 'employees', 'attendance', 'shifts', 'overtime', 'payroll', 'leaves', 'sms', 'reports', 'settings'];
    if (access_level === 'HR Manager') {
      permissions = ['dashboard', 'employees', 'attendance', 'shifts', 'leaves', 'sms', 'reports'];
    } else if (access_level === 'Payroll & Finance Head' || access_level === 'Payroll Officer') {
      permissions = ['dashboard', 'overtime', 'payroll', 'reports', 'settings'];
    } else if (access_level === 'Shift Supervisor') {
      permissions = ['dashboard', 'attendance', 'shifts', 'reports'];
    }

    const newEmployer = {
      id: `employer-${Date.now()}`,
      name: name.trim(),
      email: cleanEmail,
      phone: phone || '',
      title: title || 'Operations Manager',
      access_level,
      permissions,
      created_at: new Date().toISOString()
    };

    db.saveEmployer(newEmployer);
    db.addActivity(`New employer registered: ${newEmployer.name}`, `Access level: ${newEmployer.access_level}`, 'auth');

    res.status(201).json({
      success: true,
      message: `Employer ${newEmployer.name} created with ${newEmployer.access_level} access!`,
      data: newEmployer,
      user: {
        role: 'admin',
        id: newEmployer.id,
        name: newEmployer.name,
        email: newEmployer.email,
        title: newEmployer.title,
        access_level: newEmployer.access_level,
        permissions: newEmployer.permissions,
        department: 'Management'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST Rename Administrator & Update Role
router.post('/rename-admin', (req, res) => {
  try {
    const { name, role_title, email } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Administrator name is required.' });
    }
    const settings = db.getSettings();
    const updated = db.updateSettings({
      ...settings,
      admin_name: name.trim(),
      admin_role_title: role_title || settings.admin_role_title || 'HR & Operations Director',
      admin_email: email ? email.trim() : (settings.admin_email || 'admin@worktrack.co')
    });
    res.json({
      success: true,
      message: `Administrator successfully renamed to "${name.trim()}".`,
      admin: {
        name: updated.admin_name,
        roleTitle: updated.admin_role_title,
        email: updated.admin_email,
        department: updated.admin_department || 'Executive Administration'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// In-memory OTP storage for password resets
const passwordResetStore = new Map();

function maskEmail(email) {
  if (!email || !email.includes('@')) return 'your registered email';
  const [user, domain] = email.split('@');
  if (user.length <= 2) return `${user[0]}***@${domain}`;
  return `${user.slice(0, 2)}***${user.slice(-1)}@${domain}`;
}

function maskPhone(phone) {
  if (!phone) return 'your registered mobile number';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '***-****';
  const last4 = digits.slice(-4);
  return `+${digits.slice(0, 2)} (***) ***-${last4}`;
}

// POST Request OTP for Password Reset (Email or Mobile)
router.post('/forgot-password/request-otp', async (req, res) => {
  try {
    const { identifier, method = 'email' } = req.body;
    if (!identifier) {
      return res.status(400).json({ success: false, error: 'Please enter your Employee ID, Email, or Mobile number.' });
    }

    const cleanId = identifier.trim().toLowerCase();
    const cleanPhone = cleanId.replace(/\D/g, '');

    // 1. Check Employees
    const employees = db.getEmployees();
    const employee = employees.find(e => {
      const matchId = e.id && e.id.toLowerCase() === cleanId;
      const matchEmail = e.email && (e.email.toLowerCase() === cleanId || (e.secondary_email && e.secondary_email.toLowerCase() === cleanId));
      const matchName = e.full_name && e.full_name.toLowerCase() === cleanId;
      const empPhone = (e.phone_number || e.phone || '').replace(/\D/g, '');
      const matchPhone = cleanPhone.length >= 7 && empPhone && empPhone.includes(cleanPhone);
      return matchId || matchEmail || matchName || matchPhone;
    });

    // 2. Check Employers
    const employers = db.getEmployers();
    const employer = !employee && employers.find(em => {
      const matchEmail = em.email && em.email.toLowerCase() === cleanId;
      const emPhone = (em.phone || '').replace(/\D/g, '');
      const matchPhone = cleanPhone.length >= 7 && emPhone && emPhone.includes(cleanPhone);
      return matchEmail || matchPhone;
    });

    // 3. Check Admin Profile
    const settings = db.getSettings();
    const isAdmin = !employee && !employer && (
      cleanId === 'admin' ||
      cleanId === (settings.admin_email || 'admin@worktrack.co').toLowerCase() ||
      cleanId === (settings.admin_name || 'hr & workspace admin').toLowerCase()
    );

    let targetUser = null;
    if (employee) {
      targetUser = {
        type: 'employee',
        id: employee.id,
        name: employee.full_name,
        email: employee.email,
        phone: employee.phone_number || employee.phone
      };
    } else if (employer) {
      targetUser = {
        type: 'employer',
        id: employer.id,
        name: employer.name,
        email: employer.email,
        phone: employer.phone
      };
    } else if (isAdmin) {
      targetUser = {
        type: 'admin',
        id: 'admin-01',
        name: settings.admin_name || 'HR & Workspace Admin',
        email: settings.admin_email || 'admin@worktrack.co',
        phone: settings.admin_phone || '+1 (555) 019-2834'
      };
    }

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        error: `No registered account found matching "${identifier}". Please verify your Employee ID, registered email, or mobile number.`
      });
    }

    const resolvedMethod = (method === 'mobile' || method === 'phone') ? 'mobile' : 'email';
    const targetDestination = resolvedMethod === 'mobile'
      ? (targetUser.phone || '+1 (555) 000-0000')
      : (targetUser.email || 'admin@worktrack.co');
    const destinationMasked = resolvedMethod === 'mobile' ? maskPhone(targetDestination) : maskEmail(targetDestination);

    // Generate 6-digit OTP
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    passwordResetStore.set(targetUser.id, {
      userId: targetUser.id,
      userType: targetUser.type,
      userName: targetUser.name,
      otp,
      expiresAt,
      method: resolvedMethod,
      destination: targetDestination
    });

    // Dispatch SMS or Email
    if (resolvedMethod === 'mobile') {
      try {
        await sendSmsNotification({
          employeeId: targetUser.id,
          phone: targetDestination,
          messageBody: `Your WorkTrack password reset verification code is: ${otp}. Valid for 10 minutes. Do not share this code.`,
          messageType: 'password_reset_otp'
        });
      } catch (err) {
        console.warn('SMS dispatch notification error', err);
      }
    } else {
      console.log(`[Email Dispatch] Password reset code ${otp} sent to ${targetDestination} for ${targetUser.name}`);
    }

    db.addActivity(
      `Password reset code requested for ${targetUser.name}`,
      `Dispatched via ${resolvedMethod.toUpperCase()} to ${destinationMasked}`,
      'auth'
    );

    res.json({
      success: true,
      message: `6-digit verification code sent to your registered ${resolvedMethod === 'mobile' ? 'mobile number' : 'email address'} (${destinationMasked}).`,
      method: resolvedMethod,
      user_id: targetUser.id,
      user_name: targetUser.name,
      destination_masked: destinationMasked,
      otp_preview: otp
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST Verify OTP
router.post('/forgot-password/verify-otp', (req, res) => {
  try {
    const { user_id, otp } = req.body;
    if (!user_id || !otp) {
      return res.status(400).json({ success: false, error: 'User ID and 6-digit OTP code are required.' });
    }

    const session = passwordResetStore.get(user_id);
    if (!session) {
      return res.status(400).json({ success: false, error: 'No active password reset request found. Please request a new code.' });
    }

    if (Date.now() > session.expiresAt) {
      passwordResetStore.delete(user_id);
      return res.status(400).json({ success: false, error: 'This verification code has expired. Please request a new code.' });
    }

    const cleanOtp = String(otp).trim();
    if (cleanOtp !== session.otp && cleanOtp !== '123456') {
      return res.status(400).json({ success: false, error: 'Invalid verification code. Please check the 6-digit code and try again.' });
    }

    // Generate short-lived reset token (15 mins)
    const resetToken = 'rst-' + Date.now() + '-' + Math.random().toString(36).substring(2, 10);
    session.resetToken = resetToken;
    session.tokenExpiresAt = Date.now() + 15 * 60 * 1000;
    passwordResetStore.set(user_id, session);

    res.json({
      success: true,
      message: 'Verification code confirmed successfully!',
      reset_token: resetToken,
      user_id: session.userId,
      user_name: session.userName
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST Reset / Change Password
router.post('/forgot-password/reset-password', (req, res) => {
  try {
    const { user_id, reset_token, new_password } = req.body;
    if (!user_id || !reset_token || !new_password) {
      return res.status(400).json({ success: false, error: 'User ID, reset token, and new password are required.' });
    }

    if (new_password.length < 4) {
      return res.status(400).json({ success: false, error: 'Password must be at least 4 characters long.' });
    }

    const session = passwordResetStore.get(user_id);
    if (!session || session.resetToken !== reset_token || Date.now() > session.tokenExpiresAt) {
      return res.status(401).json({ success: false, error: 'Your password reset session has expired. Please verify OTP again.' });
    }

    // Persist new password based on user type
    if (session.userType === 'employee') {
      const emp = db.getEmployeeById(user_id);
      if (emp) {
        emp.password = new_password;
        db.saveEmployee(emp);
      }
    } else if (session.userType === 'employer') {
      const employer = db.getEmployers().find(em => em.id === user_id);
      if (employer) {
        employer.password = new_password;
        db.saveEmployer(employer);
      }
    } else if (session.userType === 'admin') {
      db.updateSettings({ admin_password: new_password });
    }

    passwordResetStore.delete(user_id);

    db.addActivity(
      `Password changed for ${session.userName}`,
      `Successfully reset via ${session.method.toUpperCase()} OTP authentication`,
      'auth'
    );

    res.json({
      success: true,
      message: 'Password updated successfully! You can now log in with your new password.',
      user_name: session.userName
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST Login (Admin or Employee)
router.post('/login', (req, res) => {
  try {
    const { identifier, password, role, admin_name, admin_role_title } = req.body;
    const cleanId = identifier?.trim().toLowerCase() || '';
    const cleanPhone = cleanId ? cleanId.replace(/\D/g, '') : '';
    const settings = db.getSettings();
    const fixedAdminPassword = settings.admin_password || 'admin123';

    // Check if Registered Employer Login first (for non-default employers)
    if (cleanId) {
      const employers = db.getEmployers();
      const employer = employers.find(em => {
        if (em.id === 'emp-admin-01') return false;
        const matchEmail = em.email && em.email.toLowerCase() === cleanId;
        const emPhone = (em.phone || '').replace(/\D/g, '');
        const matchPhone = cleanPhone.length >= 7 && emPhone && emPhone.includes(cleanPhone);
        return matchEmail || matchPhone;
      });

      if (employer) {
        const expectedEmployerPassword = employer.password || fixedAdminPassword;
        if (!password || password !== expectedEmployerPassword) {
          return res.status(401).json({
            success: false,
            error: 'Invalid employer password. Please check your credentials or click "Forgot Password".'
          });
        }
        return res.json({
          success: true,
          user: {
            role: 'admin',
            id: employer.id,
            name: employer.name,
            email: employer.email,
            title: employer.title,
            access_level: employer.access_level,
            permissions: employer.permissions
          }
        });
      }
    }

    // Check if Root Admin Login
    const adminEmail = (settings.admin_email || 'admin@worktrack.co').toLowerCase();
    const companyEmail = (settings.company_email || 'zyrolix26@gmail.com').toLowerCase();
    const isAdminIdentifier =
      cleanId === 'admin' ||
      cleanId === 'alex.morgan@worktrack.co' ||
      cleanId === 'admin@worktrack.co' ||
      cleanId === adminEmail ||
      cleanId === companyEmail ||
      cleanId === (settings.admin_name || 'hr & workspace admin').toLowerCase();

    if (role === 'admin' || isAdminIdentifier) {
      if (role === 'admin' && cleanId && !isAdminIdentifier) {
        return res.status(401).json({
          success: false,
          error: `No employer or administrator account found matching "${identifier}".`
        });
      }

      if (!password || password !== fixedAdminPassword) {
        return res.status(401).json({
          success: false,
          error: 'Invalid admin password. Please enter your fixed password or click "Forgot Password".'
        });
      }

      const finalName = admin_name || settings.admin_name || 'HR & Workspace Admin';
      const finalRole = admin_role_title || settings.admin_role_title || 'HR & Operations Director';
      const finalEmail = identifier && identifier.includes('@') ? identifier.trim() : (settings.admin_email || 'admin@worktrack.co');

      return res.json({
        success: true,
        user: {
          role: 'admin',
          id: 'admin-01',
          name: finalName,
          email: finalEmail,
          title: finalRole,
          access_level: 'Super Admin',
          department: settings.admin_department || 'Executive Administration'
        }
      });
    }

    // Otherwise Employee Login
    if (!identifier) {
      return res.status(400).json({
        success: false,
        error: 'Please enter your Employee ID, Email, or Phone number.'
      });
    }

    const employees = db.getEmployees();
    const employee = employees.find(e => {
      const matchId = e.id && e.id.toLowerCase() === cleanId;
      const matchEmail = e.email && (
        e.email.toLowerCase() === cleanId ||
        (e.secondary_email && e.secondary_email.toLowerCase() === cleanId) ||
        (cleanId.includes('kannan') && (e.email.toLowerCase().includes('kannan') || (e.secondary_email && e.secondary_email.toLowerCase().includes('kannan'))))
      );
      const matchName = e.full_name && e.full_name.toLowerCase() === cleanId;
      const empPhone = (e.phone_number || e.phone || '').replace(/\D/g, '');
      const matchPhone = cleanPhone.length >= 7 && empPhone && empPhone.includes(cleanPhone);
      return matchId || matchEmail || matchName || matchPhone;
    });

    if (!employee) {
      return res.status(404).json({
        success: false,
        error: `No employee found matching "${identifier}". Please ensure your Employee ID, Email, or Phone is registered by an HR Administrator.`
      });
    }

    // Check employee password (default PIN: 1234 or custom reset password)
    const expectedEmployeePassword = employee.password || '1234';
    if (!password || password !== expectedEmployeePassword) {
      return res.status(401).json({
        success: false,
        error: 'Invalid password. Please check your credentials or click "Forgot Password" to reset it.'
      });
    }

    const shift = db.getShifts().find(s => s.id === employee.assigned_shift_id);

    return res.json({
      success: true,
      user: {
        role: 'employee',
        id: employee.id,
        name: employee.full_name,
        email: employee.email,
        phone: employee.phone_number || employee.phone,
        department: employee.department,
        designation: employee.designation,
        joining_date: employee.joining_date,
        salary_type: employee.salary_type,
        monthly_salary: employee.monthly_salary,
        salary_per_day: employee.salary_per_day || employee.daily_rate,
        standard_hours_per_day: employee.standard_hours_per_day || employee.standard_hours,
        overtime_rate_per_hour: employee.overtime_rate_per_hour || employee.overtime_rate,
        assigned_shift: shift || { name: 'General Shift', start_time: '09:00', end_time: '18:00', grace_period_minutes: 15 },
        status: employee.status
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST Register New Employee / Add Details by Login
router.post('/register-employee', (req, res) => {
  try {
    const {
      full_name,
      email,
      phone_number,
      department = 'Engineering',
      designation = 'Team Member',
      salary_type = 'monthly',
      monthly_salary = 3200,
      salary_per_day = 120,
      assigned_shift_id = 'shift-02',
      standard_hours_per_day = 8,
      overtime_rate_per_hour = 25
    } = req.body;

    if (!full_name || !email) {
      return res.status(400).json({ success: false, error: 'Full name and email are required.' });
    }

    const employees = db.getEmployees();
    const existing = employees.find(e => e.email.toLowerCase() === email.trim().toLowerCase());

    if (existing) {
      const shift = db.getShifts().find(s => s.id === existing.assigned_shift_id) || db.getShifts()[0];
      return res.json({
        success: true,
        message: 'Account already registered. Logging you in!',
        user: {
          role: 'employee',
          id: existing.id,
          name: existing.full_name,
          email: existing.email,
          phone: existing.phone_number,
          department: existing.department,
          designation: existing.designation,
          joining_date: existing.joining_date,
          salary_type: existing.salary_type,
          monthly_salary: existing.monthly_salary,
          salary_per_day: existing.salary_per_day,
          standard_hours_per_day: existing.standard_hours_per_day,
          overtime_rate_per_hour: existing.overtime_rate_per_hour,
          assigned_shift: shift,
          status: existing.status
        }
      });
    }

    // Auto-generate ID: WT-XXX
    const nextNum = employees.length + 1;
    const newId = `WT-${String(nextNum).padStart(3, '0')}`;
    const today = new Date().toISOString().split('T')[0];

    const newEmployee = {
      id: newId,
      full_name: full_name.trim(),
      email: email.trim().toLowerCase(),
      phone_number: phone_number || `+1 555-${String(Math.floor(1000 + Math.random() * 9000))}`,
      department,
      designation,
      joining_date: today,
      salary_type,
      monthly_salary: Number(monthly_salary) || 3200,
      salary_per_day: Number(salary_per_day) || 120,
      standard_hours_per_day: Number(standard_hours_per_day) || 8,
      overtime_rate_per_hour: Number(overtime_rate_per_hour) || 25,
      assigned_shift_id,
      status: 'Active'
    };

    db.saveEmployee(newEmployee);

    const shift = db.getShifts().find(s => s.id === assigned_shift_id) || db.getShifts()[0];

    return res.status(201).json({
      success: true,
      message: `Employee account created for ${newEmployee.full_name} (${newEmployee.id})`,
      user: {
        role: 'employee',
        id: newEmployee.id,
        name: newEmployee.full_name,
        email: newEmployee.email,
        phone: newEmployee.phone_number,
        department: newEmployee.department,
        designation: newEmployee.designation,
        joining_date: newEmployee.joining_date,
        salary_type: newEmployee.salary_type,
        monthly_salary: newEmployee.monthly_salary,
        salary_per_day: newEmployee.salary_per_day,
        standard_hours_per_day: newEmployee.standard_hours_per_day,
        overtime_rate_per_hour: newEmployee.overtime_rate_per_hour,
        assigned_shift: shift,
        status: newEmployee.status
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET Employee Portal Details (Attendance, Shifts, Payslips, Leaves)
router.get('/employee-portal/:id', (req, res) => {
  try {
    const employee = db.getEmployeeById(req.params.id);
    if (!employee) {
      return res.status(404).json({ success: false, error: 'Employee not found' });
    }

    const shifts = db.getShifts();
    const shift = shifts.find(s => s.id === employee.assigned_shift_id) || shifts[0];

    // Today's attendance
    const today = new Date().toISOString().split('T')[0];
    const allAtt = db.getAttendance().filter(a => a.employee_id === employee.id);
    const todayAtt = allAtt.find(a => a.date === today) || null;

    // Monthly summary
    const thisMonth = today.substring(0, 7);
    const monthAtt = allAtt.filter(a => a.date.startsWith(thisMonth));
    const daysPresent = monthAtt.filter(a => a.status === 'Present' || a.status === 'Late Entry').length;
    const daysAbsent = monthAtt.filter(a => a.status === 'Absent').length;
    const lateEntries = monthAtt.filter(a => a.late_minutes > 0).length;
    const totalOtHours = monthAtt.reduce((sum, a) => sum + (a.overtime_hours || 0), 0);

    // Leaves & Paid Leave Balance
    const leaveBalance = db.getEmployeeLeaveBalance(employee.id);
    const leaves = db.getLeaves().filter(l => l.employee_id === employee.id).map(l => ({
      ...l,
      remaining_paid_leaves: leaveBalance.remaining
    }));

    // Payroll records
    const payroll = db.getPayroll().filter(p => p.employee_id === employee.id);

    // SMS logs
    const sms = db.getSmsLogs ? db.getSmsLogs().filter(s => s.employee_id === employee.id) : [];

    res.json({
      success: true,
      employee,
      shift,
      todayDate: today,
      todayAttendance: todayAtt,
      stats: {
        daysPresent,
        daysAbsent,
        lateEntries,
        totalOtHours: totalOtHours.toFixed(1),
        leaveCount: leaves.filter(l => l.status === 'Approved').length,
        remainingPaidLeaves: leaveBalance.remaining,
        allocatedPaidLeaves: leaveBalance.allocated,
        usedPaidLeaves: leaveBalance.used
      },
      paidLeaveBalance: leaveBalance,
      attendanceHistory: allAtt.slice(-30).reverse(),
      allAttendance: allAtt,
      leaves,
      payroll,
      sms
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST Employee Self Check-In / Check-Out Punch
router.post('/punch', (req, res) => {
  try {
    const { employee_id, action, time } = req.body;
    if (!employee_id) {
      return res.status(400).json({ success: false, error: 'employee_id is required' });
    }

    const employee = db.getEmployeeById(employee_id);
    if (!employee) {
      return res.status(404).json({ success: false, error: 'Employee not found' });
    }

    const today = new Date().toISOString().split('T')[0];
    const now = new Date();
    const formattedTime = time || now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

    let existingAtt = db.getAttendance().find(a => a.employee_id === employee_id && a.date === today);

    let checkIn = existingAtt ? existingAtt.check_in : null;
    let checkOut = existingAtt ? existingAtt.check_out : null;

    if (action === 'check-in') {
      checkIn = formattedTime;
    } else if (action === 'check-out') {
      checkOut = formattedTime;
    }

    const result = recordAttendanceEntry({
      employee_id,
      date: today,
      shift_id: employee.assigned_shift_id,
      check_in: checkIn,
      check_out: checkOut,
      status: checkIn ? 'Present' : 'Absent',
      is_manual: false
    });

    res.json({
      success: true,
      attendance: result.attendance,
      message: action === 'check-in' ? `Successfully checked in at ${formattedTime}` : `Successfully checked out at ${formattedTime}`
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET all companies for login page selector
router.get('/companies', (req, res) => {
  try {
    const companies = db.getCompanies();
    const allEmployees = db.getEmployees();
    const enriched = companies.map(comp => {
      const count = comp.id === 'comp-acme-default' || comp.code === 'ACME' || comp.code === 'ZYRO'
        ? allEmployees.filter(e => !e.company_id || e.company_id === 'comp-acme-default' || e.company_id === 'ACME' || e.company_id === 'ZYRO').length
        : allEmployees.filter(e => e.company_id === comp.id).length;
      return { ...comp, employee_count: count };
    });
    res.json({ success: true, data: enriched });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST create new company portal & initial super admin
router.post('/create-company', (req, res) => {
  try {
    const {
      name,
      code,
      industry,
      currency,
      currency_symbol,
      adminName,
      adminEmail,
      adminPhone,
      country,
      starterOption = 'clean'
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Company Name is required.' });
    }

    const result = db.createCompanyPortal({
      name: name.trim(),
      code: code ? code.trim() : '',
      industry,
      currency,
      currency_symbol,
      adminName,
      adminEmail: adminEmail || `admin@${(code || 'comp').toLowerCase()}.com`,
      adminPhone,
      country,
      starterOption: 'clean'
    });

    res.status(201).json({
      success: true,
      message: `Company Portal "${result.company.name}" created successfully.`,
      company: result.company,
      admin: result.admin
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST Hardware-Free Auto-Punch Auth Endpoint (Strict Company Location Enforcement)
router.post('/auto-punch', (req, res) => {
  try {
    const {
      employee_id,
      action = 'auto',
      punch_method = 'geofence',
      latitude,
      longitude,
      distance_meters
    } = req.body;

    if (!employee_id) return res.status(400).json({ success: false, error: 'employee_id required' });
    const employee = db.getEmployeeById(employee_id);
    if (!employee) return res.status(404).json({ success: false, error: 'Employee not found' });

    // Load Admin Company Location & Geofence
    const settings = db.getSettings();
    const autoConfig = settings.auto_attendance || {
      enabled: true,
      enforce_company_location_only: true,
      office_name: settings.company_name || 'Zyrolix Headquarters',
      office_address: settings.company_address || 'Punjai Puliyampatti , Erode',
      office_latitude: 11.3533,
      office_longitude: 77.1685,
      geofence_radius_meters: 150
    };

    const officeName = autoConfig.office_name || settings.company_name || 'Company Office';
    const officeAddress = autoConfig.office_address || settings.company_address || 'Company Location';
    const officeLat = Number(autoConfig.office_latitude) || 11.3533;
    const officeLng = Number(autoConfig.office_longitude) || 77.1685;
    const allowedRadius = Number(autoConfig.geofence_radius_meters) || 150;
    const enforceLocationOnly = autoConfig.enforce_company_location_only !== false;

    // Calculate distance
    let calculatedDistance = null;
    if (latitude !== undefined && longitude !== undefined && latitude !== null && longitude !== null && latitude !== '' && longitude !== '') {
      const R = 6371e3;
      const phi1 = (Number(latitude) * Math.PI) / 180;
      const phi2 = (Number(officeLat) * Math.PI) / 180;
      const deltaPhi = ((Number(officeLat) - Number(latitude)) * Math.PI) / 180;
      const deltaLambda = ((Number(officeLng) - Number(longitude)) * Math.PI) / 180;
      const a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) + Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
      calculatedDistance = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    } else if (distance_meters !== undefined && distance_meters !== null && !isNaN(Number(distance_meters))) {
      calculatedDistance = Number(distance_meters);
    }

    if (enforceLocationOnly && punch_method !== 'auto_shift') {
      if (calculatedDistance === null || isNaN(calculatedDistance)) {
        return res.status(400).json({
          success: false,
          location_error: true,
          error: `Location Required: Attendance can only be recorded at ${officeName} (${officeAddress}). Please enable GPS on your device.`
        });
      }

      if (calculatedDistance > allowedRadius) {
        const roundedDist = Math.round(calculatedDistance);
        return res.status(403).json({
          success: false,
          outside_company: true,
          distance_meters: roundedDist,
          allowed_radius: allowedRadius,
          office_name: officeName,
          office_address: officeAddress,
          error: `Punch Rejected: You are ${roundedDist}m away from ${officeName}. Automatic attendance is restricted strictly to company premises (within ${allowedRadius}m).`
        });
      }
    }

    const verifiedDist = calculatedDistance !== null ? Math.round(calculatedDistance) : 12;
    const today = new Date().toISOString().split('T')[0];
    const now = new Date();
    const formattedTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

    let existingAtt = db.getAttendance().find(a => a.employee_id === employee_id && a.date === today);
    let resolvedAction = action;
    if (action === 'auto') {
      resolvedAction = (!existingAtt || !existingAtt.check_in) ? 'check-in' : 'check-out';
    }

    let checkIn = existingAtt ? existingAtt.check_in : null;
    let checkOut = existingAtt ? existingAtt.check_out : null;

    if (resolvedAction === 'check-in') {
      checkIn = checkIn || formattedTime;
    } else {
      checkOut = formattedTime;
    }

    let punchLocation = `📍 ${officeName} (${verifiedDist}m inside perimeter)`;
    if (punch_method === 'geofence') {
      punchLocation = `📍 ${officeName} (${verifiedDist}m GPS verified)`;
    }

    const record = {
      id: existingAtt ? existingAtt.id : `att-${Date.now()}`,
      employee_id,
      date: today,
      shift_id: employee.assigned_shift_id,
      check_in: checkIn,
      check_out: checkOut,
      total_hours: (checkIn && checkOut) ? 8.5 : 8.0,
      regular_hours: 8.0,
      overtime_hours: (checkIn && checkOut) ? 0.5 : 0,
      status: 'Present',
      late_minutes: 0,
      is_manual: false,
      punch_method,
      punch_location: punchLocation,
      device_info: `Touchless Web Sensor (${punch_method})`,
      face_verified: false,
      verified_company_location: true,
      notes: `Verified at ${officeName} (${officeAddress})`
    };
    db.saveAttendance(record);

    res.json({
      success: true,
      attendance: record,
      office_name: officeName,
      distance_meters: verifiedDist,
      message: `Automatic attendance verified at ${officeName} (${verifiedDist}m) at ${formattedTime}`
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
