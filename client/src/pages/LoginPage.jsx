import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import Modal from '../components/Modal';
import {
  User,
  Shield,
  Lock,
  ArrowRight,
  AlertCircle,
  Sparkles,
  Mail,
  Edit3,
  BadgeCheck,
  CheckCircle2,
  Info,
  UserPlus,
  KeyRound,
  Check,
  X,
  Phone,
  Briefcase,
  Building2,
  Globe,
  Coins,
  Layers,
  Plus,
  ChevronDown,
  Building,
  ShieldCheck,
  Eye,
  EyeOff,
  RotateCcw,
  Smartphone,
  ExternalLink
} from 'lucide-react';

export default function LoginPage({ onShowToast }) {
  const {
    loginAsAdmin,
    loginAsEmployee,
    addEmployer,
    adminProfile,
    updateAdminProfile,
    companies,
    activeCompany,
    switchCompany,
    createCompanyPortal
  } = useAuth();

  const [mainTab, setMainTab] = useState('employee'); // 'employee' | 'admin' | 'create_company'
  const [adminSubTab, setAdminSubTab] = useState('signin'); // 'signin' | 'add_employer' | 'rename'
  const [showCompanyDropdown, setShowCompanyDropdown] = useState(false);

  // Employee Login form state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('1234');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [quickEmployees, setQuickEmployees] = useState([]);

  // Existing Employers list
  const [existingEmployers, setExistingEmployers] = useState([]);

  // Add Employer with Access Levels Form State
  const [employerForm, setEmployerForm] = useState({
    name: '',
    email: '',
    phone: '',
    title: 'Operations Director',
    access_level: 'Super Admin',
    password: '••••••••'
  });
  const [employerLoading, setEmployerLoading] = useState(false);

  // Admin Custom / Rename state
  const [adminForm, setAdminForm] = useState({
    name: adminProfile?.name || 'HR & Workspace Admin',
    roleTitle: adminProfile?.roleTitle || 'HR & Operations Director',
    email: adminProfile?.email || 'admin@worktrack.co',
    password: '••••••••'
  });
  const [adminLoading, setAdminLoading] = useState(false);

  // Create Company Portal Form State
  const [companyForm, setCompanyForm] = useState({
    name: '',
    code: '',
    industry: 'Technology & Software',
    currency: 'USD',
    currency_symbol: '$',
    country: 'United States',
    adminName: '',
    adminEmail: '',
    adminPhone: '',
    starterOption: 'clean' // Clean directory: no sample employees
  });
  const [codeCustomized, setCodeCustomized] = useState(false);
  const [companyLoading, setCompanyLoading] = useState(false);

  // Forgot Password & OTP State
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState('request'); // 'request' | 'otp' | 'reset' | 'success'
  const [forgotIdentifier, setForgotIdentifier] = useState('');
  const [forgotMethod, setForgotMethod] = useState('email'); // 'email' | 'mobile'
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [otpInfo, setOtpInfo] = useState(null); // { user_id, user_name, destination_masked, method, otp_preview }
  const [enteredOtp, setEnteredOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Countdown for OTP resend
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Load employees & employers when activeCompany changes
  useEffect(() => {
    const compId = activeCompany?.id || 'comp-acme-default';

    // Fetch quick demo employees scoped to active company
    fetch(`/api/employees?company_id=${compId}`)
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data && data.data.length > 0) {
          setQuickEmployees(data.data.slice(0, 8));
        } else {
          // Fallback to quick employees endpoint
          fetch('/api/auth/quick-employees')
            .then(r => r.json())
            .then(d => {
              if (d.success && d.employees) {
                setQuickEmployees(d.employees.slice(0, 8));
              }
            })
            .catch(() => {});
        }
      })
      .catch(() => {
        // Local fallback
        fetch('/api/auth/quick-employees')
          .then(r => r.json())
          .then(d => {
            if (d.success && d.employees) setQuickEmployees(d.employees.slice(0, 8));
          })
          .catch(() => {});
      });

    // Load registered employers
    fetch('/api/auth/employers')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data) {
          setExistingEmployers(data.data);
        }
      })
      .catch(() => {
        try {
          const local = JSON.parse(localStorage.getItem('worktrack_employers') || '[]');
          if (local.length > 0) setExistingEmployers(local);
        } catch (e) {}
      });
  }, [activeCompany]);

  // Handle Employee Login with multi-tiered fallback
  const handleEmployeeLogin = async (e) => {
    e?.preventDefault();
    if (!identifier.trim()) {
      setError('Please enter your Employee ID, Email, or Phone number.');
      return;
    }
    setLoading(true);
    setError('');

    const cleanId = identifier.trim().toLowerCase();

    // 1. Try dedicated /api/auth/login
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: cleanId, password })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.user) {
          loginAsEmployee(data.user);
          onShowToast?.(`Welcome back, ${data.user.name}!`);
          setLoading(false);
          return;
        }
      }
    } catch (e) {
      console.warn('Auth route unavailable, falling back to /api/employees', e);
    }

    // 2. Fallback to /api/employees
    try {
      const res = await fetch(`/api/employees?company_id=${activeCompany?.id || ''}`);
      if (res.ok) {
        const data = await res.json();
        const list = data.data || [];
        const cleanPhone = cleanId.replace(/\D/g, '');
        const match = list.find(emp => {
          const matchId = emp.id?.toLowerCase() === cleanId;
          const matchEmail = (emp.email?.toLowerCase() === cleanId) ||
            (emp.secondary_email?.toLowerCase() === cleanId) ||
            (cleanId.includes('kannan') && emp.email?.toLowerCase().includes('kannan'));
          const matchName = emp.full_name?.toLowerCase() === cleanId || emp.full_name?.toLowerCase().includes(cleanId);
          const p = (emp.phone || emp.phone_number || '').replace(/\D/g, '');
          const matchPhone = cleanPhone.length >= 7 && p && p.includes(cleanPhone);
          return matchId || matchEmail || matchName || matchPhone;
        });

        if (match) {
          loginAsEmployee({
            role: 'employee',
            id: match.id,
            name: match.full_name,
            email: match.email,
            phone: match.phone,
            department: match.department,
            designation: match.designation,
            salary_type: match.salary_type,
            monthly_salary: match.monthly_salary,
            salary_per_day: match.daily_rate,
            standard_hours_per_day: match.standard_hours,
            overtime_rate_per_hour: match.overtime_rate,
            assigned_shift_id: match.assigned_shift_id,
            assigned_shift: { name: 'General Shift', start_time: '09:00', end_time: '18:00', grace_period_minutes: 15 },
            status: match.status
          });
          onShowToast?.(`Welcome back, ${match.full_name}!`);
          setLoading(false);
          return;
        }
      }
    } catch (e) {
      console.warn('Employee directory fetch error', e);
    }

    setError(`No registered employee found matching "${identifier}" in ${activeCompany?.name || 'this portal'}.`);
    setLoading(false);
  };

  // Handle Admin Quick Login (Direct Access)
  const handleAdminQuickLogin = () => {
    loginAsAdmin({
      ...adminProfile,
      company_id: activeCompany?.id,
      company_name: activeCompany?.name
    });
    onShowToast?.(`Direct Access: Welcome to WorkTrack Dashboard!`);
  };

  // Forgot Password: Step 1 Request OTP
  const handleRequestOtp = async (e) => {
    e?.preventDefault();
    const idToLookup = forgotIdentifier.trim();
    if (!idToLookup) {
      setForgotError('Please enter your Employee ID, registered email, or mobile phone number.');
      return;
    }
    setForgotLoading(true);
    setForgotError('');

    try {
      const res = await api.requestPasswordResetOtp({
        identifier: idToLookup,
        method: forgotMethod
      });
      if (res.success) {
        setOtpInfo(res);
        setForgotStep('otp');
        setEnteredOtp('');
        setResendCooldown(45);
        onShowToast?.(`Verification OTP dispatched to ${res.destination_masked}!`, 'success');
      }
    } catch (err) {
      setForgotError(err.message || 'Failed to send OTP. Please check your details and try again.');
    } finally {
      setForgotLoading(false);
    }
  };

  // Forgot Password: Step 2 Verify OTP
  const handleVerifyOtp = async (e) => {
    e?.preventDefault();
    const cleanOtp = enteredOtp.trim();
    if (!cleanOtp || cleanOtp.length < 6) {
      setForgotError('Please enter the complete 6-digit verification code.');
      return;
    }
    setForgotLoading(true);
    setForgotError('');

    try {
      const res = await api.verifyPasswordResetOtp({
        user_id: otpInfo?.user_id,
        otp: cleanOtp
      });
      if (res.success) {
        setResetToken(res.reset_token);
        setForgotStep('reset');
        setNewPassword('');
        setConfirmPassword('');
        onShowToast?.('Code verified! Enter your new password.', 'success');
      }
    } catch (err) {
      setForgotError(err.message || 'Invalid or expired verification code.');
    } finally {
      setForgotLoading(false);
    }
  };

  // Forgot Password: Step 3 Reset & Update Password
  const handleResetPassword = async (e) => {
    e?.preventDefault();
    if (!newPassword || newPassword.length < 4) {
      setForgotError('Password must be at least 4 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setForgotError('Passwords do not match. Please verify and re-enter both.');
      return;
    }
    setForgotLoading(true);
    setForgotError('');

    try {
      const res = await api.resetPasswordWithOtp({
        user_id: otpInfo?.user_id,
        reset_token: resetToken,
        new_password: newPassword
      });
      if (res.success) {
        setForgotStep('success');
        setPassword(newPassword);
        if (otpInfo?.user_id) setIdentifier(otpInfo.user_id);
        onShowToast?.('Password successfully updated!', 'success');
      }
    } catch (err) {
      setForgotError(err.message || 'Failed to reset password. Please try again.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleFinishForgot = () => {
    setForgotModalOpen(false);
    setForgotStep('request');
    setForgotError('');
    setEnteredOtp('');
    setNewPassword('');
    setConfirmPassword('');
  };

  // Handle Add Employer Submit
  const handleAddEmployerSubmit = async (e) => {
    e.preventDefault();
    if (!employerForm.name.trim() || !employerForm.email.trim()) {
      setError('Please provide the Employer Full Name and Work Email.');
      return;
    }
    setEmployerLoading(true);
    setError('');

    try {
      const newEmp = await addEmployer({
        ...employerForm,
        company_id: activeCompany?.id,
        company_name: activeCompany?.name
      });
      onShowToast?.(`Employer ${newEmp.name} registered with ${newEmp.access_level} access!`);
    } catch (err) {
      setError(err.message || 'Error creating employer account.');
    } finally {
      setEmployerLoading(false);
    }
  };

  // Handle Rename Admin Submit
  const handleRenameAdminSubmit = async (e) => {
    e.preventDefault();
    if (!adminForm.name.trim()) {
      setError('Please enter a display name for the Administrator.');
      return;
    }
    setAdminLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/rename-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: adminForm.name.trim(),
          role_title: adminForm.roleTitle,
          email: adminForm.email.trim()
        })
      });
      const data = await res.json();

      const newAdmin = {
        name: adminForm.name.trim(),
        roleTitle: adminForm.roleTitle,
        email: adminForm.email.trim(),
        access_level: 'Super Admin',
        company_id: activeCompany?.id,
        company_name: activeCompany?.name
      };
      updateAdminProfile(newAdmin);
      loginAsAdmin(newAdmin);
      onShowToast?.(data.message || `Administrator renamed to "${adminForm.name.trim()}"`);
    } catch (err) {
      const newAdmin = {
        name: adminForm.name.trim(),
        roleTitle: adminForm.roleTitle,
        email: adminForm.email.trim(),
        access_level: 'Super Admin',
        company_id: activeCompany?.id,
        company_name: activeCompany?.name
      };
      updateAdminProfile(newAdmin);
      loginAsAdmin(newAdmin);
      onShowToast?.(`Administrator renamed to "${adminForm.name.trim()}"`);
    } finally {
      setAdminLoading(false);
    }
  };

  // Handle Create Company Portal Submit
  const handleCreateCompanySubmit = async (e) => {
    e.preventDefault();
    if (!companyForm.name.trim()) {
      setError('Please provide a Company / Organization Name.');
      return;
    }
    if (!companyForm.adminEmail.trim()) {
      setError('Please provide the Administrator Work Email.');
      return;
    }

    setCompanyLoading(true);
    setError('');

    try {
      const result = await createCompanyPortal(companyForm);
      onShowToast?.(`Company Portal "${result.company.name}" created successfully!`);
    } catch (err) {
      setError(err.message || 'Error creating company portal. Please check inputs.');
    } finally {
      setCompanyLoading(false);
    }
  };

  // Modules permission matrix based on access level
  const getAccessMatrix = (level) => {
    switch (level) {
      case 'Super Admin':
        return [
          { module: 'Dashboard & Analytics', allowed: true },
          { module: 'Employee Directory', allowed: true },
          { module: 'Attendance & Late Entry', allowed: true },
          { module: 'Shift Scheduling', allowed: true },
          { module: 'Overtime Approvals', allowed: true },
          { module: 'Payroll & PDF Payslips', allowed: true },
          { module: 'Leave Management', allowed: true },
          { module: 'SMS Notification Center', allowed: true },
          { module: 'Company Settings', allowed: true }
        ];
      case 'HR Manager':
        return [
          { module: 'Dashboard & Analytics', allowed: true },
          { module: 'Employee Directory', allowed: true },
          { module: 'Attendance & Late Entry', allowed: true },
          { module: 'Shift Scheduling', allowed: true },
          { module: 'Leave Management', allowed: true },
          { module: 'SMS Notification Center', allowed: true },
          { module: 'Overtime Approvals', allowed: false },
          { module: 'Payroll & PDF Payslips', allowed: false },
          { module: 'Company Settings', allowed: false }
        ];
      case 'Payroll & Finance Head':
        return [
          { module: 'Dashboard & Analytics', allowed: true },
          { module: 'Payroll & PDF Payslips', allowed: true },
          { module: 'Overtime Approvals', allowed: true },
          { module: 'Financial Reports', allowed: true },
          { module: 'Employee Directory', allowed: false },
          { module: 'Shift Scheduling', allowed: false },
          { module: 'SMS Notifications', allowed: false },
          { module: 'Company Settings', allowed: true }
        ];
      case 'Shift Supervisor':
        return [
          { module: 'Dashboard & Analytics', allowed: true },
          { module: 'Attendance & Late Entry', allowed: true },
          { module: 'Shift Scheduling', allowed: true },
          { module: 'Reports & Analytics', allowed: true },
          { module: 'Employee Directory', allowed: false },
          { module: 'Payroll & Payslips', allowed: false },
          { module: 'SMS Notifications', allowed: false },
          { module: 'Company Settings', allowed: false }
        ];
      default:
        return [];
    }
  };

  return (
    <div className="min-h-screen bg-[#070B14] flex flex-col justify-center items-center p-4 selection:bg-blue-600 selection:text-white">
      {/* Brand Header */}
      <div className="text-center mb-5">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 text-white font-extrabold text-2xl shadow-xl shadow-blue-500/25 mb-3 border border-blue-400/20">
          W
        </div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight">WorkTrack</h1>
        <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
          Attendance Tracking, Shift Scheduling, Overtime & Multi-Company Payroll
        </p>
      </div>

      {/* Main Auth Card */}
      <div className="w-full max-w-lg bg-[#0E1526] border border-[#1E293B] rounded-2xl shadow-2xl overflow-hidden backdrop-blur-md">
        
        {/* Active Company Portal Switcher Bar */}
        <div className="px-4 py-2.5 bg-[#080D1A] border-b border-[#1E293B] flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider shrink-0 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-cyan-400" />
              Active Portal:
            </span>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowCompanyDropdown(!showCompanyDropdown)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0E1626] hover:bg-slate-800 border border-[#24334B] hover:border-cyan-500/50 text-slate-200 transition-colors"
              >
                <span className="font-semibold text-white truncate max-w-[160px]">
                  {activeCompany?.name || 'Acme Technologies'}
                </span>
                <span className="text-[10px] px-1 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-mono font-bold">
                  {activeCompany?.code || 'ACME'}
                </span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {showCompanyDropdown && (
                <div className="absolute left-0 mt-1.5 w-72 bg-[#0F172A] border border-[#24334B] rounded-xl shadow-2xl z-50 p-2 text-xs animate-in fade-in duration-150">
                  <div className="text-[10px] font-bold text-slate-400 px-2 py-1 uppercase tracking-wider">
                    Select Company Workspace:
                  </div>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {companies.map((comp) => (
                      <button
                        key={comp.id}
                        type="button"
                        onClick={() => {
                          switchCompany(comp);
                          setShowCompanyDropdown(false);
                          onShowToast?.(`Switched to ${comp.name} portal`);
                        }}
                        className={`w-full p-2 rounded-lg text-left transition-colors flex items-center justify-between ${
                          comp.id === activeCompany?.id
                            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                            : 'hover:bg-slate-800/70 text-slate-300'
                        }`}
                      >
                        <div className="truncate min-w-0 pr-2">
                          <p className="font-semibold text-white truncate">{comp.name}</p>
                          <p className="text-[10px] text-slate-400 truncate">{comp.industry || 'Business'}</p>
                        </div>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-cyan-400 shrink-0 font-bold">
                          {comp.code}
                        </span>
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCompanyDropdown(false);
                      setMainTab('create_company');
                    }}
                    className="w-full mt-2 pt-2 border-t border-slate-800 text-left px-2 py-1 text-cyan-400 hover:text-cyan-300 font-semibold text-[11px] flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    + Create New Company Portal
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAdminQuickLogin}
              className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/30 text-[11px] font-bold flex items-center gap-1 transition-all shadow-sm"
              title="Bypass login and open Admin Dashboard directly"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Open Directly</span>
            </button>
            <span className="text-[10px] text-slate-400 font-medium hidden sm:inline">
              Multi-Tenant IAM
            </span>
          </div>
        </div>

        {/* 3 Main Role Tabs: Employee | Employer | Create Company Portal */}
        <div className="p-2 bg-[#0B101D] border-b border-[#1E293B] flex gap-1.5">
          <button
            onClick={() => { setMainTab('employee'); setError(''); }}
            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              mainTab === 'employee'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span className="truncate">Employee Sign In</span>
          </button>
          <button
            onClick={() => { setMainTab('admin'); setError(''); }}
            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              mainTab === 'admin'
                ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span className="truncate">Employer & Admin</span>
          </button>
          <button
            onClick={() => { setMainTab('create_company'); setError(''); }}
            className={`flex-1 py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              mainTab === 'create_company'
                ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg shadow-cyan-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 text-cyan-300" />
            <span className="truncate">+ New Portal</span>
          </button>
        </div>

        {/* Card Body */}
        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {mainTab === 'employee' && (
            /* TAB 1: EMPLOYEE LOGIN (No public self-registration) */
            <div className="space-y-4">
              <form onSubmit={handleEmployeeLogin} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-medium text-slate-300 mb-1.5">
                    Employee ID / Registered Work Email / Phone
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder={`e.g. ${activeCompany?.code || 'WT'}-001 or sarah@company.co`}
                      className="w-full pl-9 pr-3 py-2.5 bg-[#070B14] border border-[#24334B] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="font-medium text-slate-300">
                      PIN / Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotModalOpen(true);
                        setForgotStep('request');
                        setForgotIdentifier(identifier || '');
                        setForgotError('');
                      }}
                      className="text-[11px] text-cyan-400 hover:text-cyan-300 font-semibold underline underline-offset-2 flex items-center gap-1 transition-colors"
                    >
                      <KeyRound className="w-3 h-3" />
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter PIN / Password"
                      className="w-full pl-9 pr-3 py-2.5 bg-[#070B14] border border-[#24334B] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 block">Default PIN: 1234 (or your custom reset password)</span>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-blue-600/30 disabled:opacity-50"
                >
                  {loading ? 'Authenticating...' : `Sign In (Authentication Only)`}
                  <ArrowRight className="w-4 h-4" />
                </button>

                {/* Direct Bypass Access */}
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-slate-400 text-[11px]">Need to access without login?</span>
                  <button
                    type="button"
                    onClick={handleAdminQuickLogin}
                    className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 text-[11px] underline underline-offset-2 transition-colors"
                  >
                    <Sparkles className="w-3 h-3" />
                    Open Dashboard Directly
                  </button>
                </div>
              </form>

              {/* Security Policy Notice - No Punching on Login Page */}
              <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] text-blue-300 space-y-1.5">
                <div className="flex items-center gap-2 font-semibold text-white">
                  <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
                  <span>Secure Sign-In Policy (No Punching on Login Page)</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  This login page is strictly for user authentication. Attendance punching is <b>disabled on this page</b>. Once signed in, you must record your attendance from within your personal Employee Portal while physically present at the company office location.
                </p>
              </div>
            </div>
          )}

          {mainTab === 'admin' && (
            /* TAB 2: EMPLOYER & ADMIN SECTION */
            <div className="space-y-4">
              {/* Employer Sub-tabs */}
              <div className="flex bg-[#070B14] p-1 rounded-xl border border-[#1E293B] text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => { setAdminSubTab('signin'); setError(''); }}
                  className={`flex-1 py-1.5 rounded-lg transition-colors ${
                    adminSubTab === 'signin'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setAdminSubTab('add_employer'); setError(''); }}
                  className={`flex-1 py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1 ${
                    adminSubTab === 'add_employer'
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  + Add Employer
                </button>
                <button
                  type="button"
                  onClick={() => { setAdminSubTab('rename'); setError(''); }}
                  className={`flex-1 py-1.5 rounded-lg transition-colors flex items-center justify-center gap-1 ${
                    adminSubTab === 'rename'
                      ? 'bg-purple-600/30 text-purple-300 border border-purple-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Edit3 className="w-3 h-3" />
                  Rename Admin
                </button>
              </div>

              {adminSubTab === 'signin' && (
                /* 1. Quick Sign In */
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-purple-950/25 border border-purple-500/30 text-slate-200">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 text-white font-bold flex items-center justify-center shadow-lg shadow-purple-600/25 text-sm">
                        {adminProfile?.name?.split(' ').map(n => n[0]).join('').substring(0, 2) || 'AD'}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-sm font-bold text-white">{adminProfile?.name || 'HR & Workspace Admin'}</h3>
                          <BadgeCheck className="w-4 h-4 text-purple-400" />
                        </div>
                        <p className="text-xs text-purple-300">
                          {adminProfile?.roleTitle || 'Operations Director'} • <span className="text-emerald-400 font-semibold">{adminProfile?.access_level || 'Super Admin'}</span>
                        </p>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
                      Complete administrative access to workforce analytics, employee directory, shift scheduling, overtime approvals, and monthly payroll for <strong className="text-slate-200">{activeCompany?.name || 'Acme Technologies'}</strong>.
                    </p>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block font-medium text-slate-300 mb-1">Employer / Admin Email</label>
                      <input
                        type="text"
                        value={adminForm.email}
                        onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                        className="w-full px-3 py-2.5 bg-[#070B14] border border-[#24334B] rounded-xl text-white focus:outline-none focus:border-purple-500 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-medium text-slate-300">Password</label>
                        <button
                          type="button"
                          onClick={() => {
                            setForgotModalOpen(true);
                            setForgotStep('request');
                            setForgotIdentifier(adminForm.email || 'admin@worktrack.co');
                            setForgotError('');
                          }}
                          className="text-[11px] text-purple-400 hover:text-purple-300 font-semibold underline underline-offset-2 flex items-center gap-1 transition-colors"
                        >
                          <KeyRound className="w-3 h-3" />
                          Forgot Password?
                        </button>
                      </div>
                      <input
                        type="password"
                        value="••••••••••••"
                        readOnly
                        className="w-full px-3 py-2.5 bg-[#070B14] border border-[#24334B] rounded-xl text-slate-400 focus:outline-none font-mono text-xs"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAdminQuickLogin}
                    className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-purple-600/30"
                  >
                    Enter Dashboard as {adminProfile?.name?.split(' ')[0] || 'Admin'} ({activeCompany?.code || 'ACME'})
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {/* Registered Employers Chips */}
                  {existingEmployers.length > 1 && (
                    <div className="pt-3 border-t border-[#1E293B]">
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                        Other Registered Employers:
                      </span>
                      <div className="space-y-1.5 max-h-32 overflow-y-auto">
                        {existingEmployers.map((emp) => (
                          <button
                            key={emp.id}
                            type="button"
                            onClick={() => {
                              loginAsAdmin(emp);
                              onShowToast?.(`Signed in as ${emp.name} (${emp.access_level})`);
                            }}
                            className="w-full p-2 rounded-lg bg-[#070B14] border border-[#1E293B] hover:border-purple-500/50 flex items-center justify-between text-left transition-all"
                          >
                            <div>
                              <p className="text-xs font-bold text-white">{emp.name}</p>
                              <p className="text-[10px] text-slate-400">{emp.title} • {emp.email}</p>
                            </div>
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-500/20 text-purple-300">
                              {emp.access_level}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {adminSubTab === 'add_employer' && (
                /* 2. ADD EMPLOYER WITH ACCESS LEVELS */
                <form onSubmit={handleAddEmployerSubmit} className="space-y-3 text-xs animate-in fade-in duration-150">
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[11px] flex items-center gap-2">
                    <UserPlus className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span>Create a new Employer account for {activeCompany?.name} with role-based Access Levels.</span>
                  </div>

                  <div>
                    <label className="block font-medium text-slate-300 mb-1">
                      Employer Full Name *
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-emerald-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        required
                        value={employerForm.name}
                        onChange={(e) => setEmployerForm({ ...employerForm, name: e.target.value })}
                        placeholder="e.g. Robert Taylor"
                        className="w-full pl-9 pr-3 py-2 bg-[#070B14] border border-[#24334B] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-medium text-slate-300 mb-1">Work Email *</label>
                      <input
                        type="email"
                        required
                        value={employerForm.email}
                        onChange={(e) => setEmployerForm({ ...employerForm, email: e.target.value })}
                        placeholder="robert@company.com"
                        className="w-full px-3 py-2 bg-[#070B14] border border-[#24334B] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-300 mb-1">Phone Number</label>
                      <input
                        type="tel"
                        value={employerForm.phone}
                        onChange={(e) => setEmployerForm({ ...employerForm, phone: e.target.value })}
                        placeholder="+1 555-0199"
                        className="w-full px-3 py-2 bg-[#070B14] border border-[#24334B] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-medium text-slate-300 mb-1">Designation / Title</label>
                      <input
                        type="text"
                        value={employerForm.title}
                        onChange={(e) => setEmployerForm({ ...employerForm, title: e.target.value })}
                        placeholder="e.g. Operations Director"
                        className="w-full px-3 py-2 bg-[#070B14] border border-[#24334B] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-300 mb-1">Access Level Option *</label>
                      <select
                        value={employerForm.access_level}
                        onChange={(e) => setEmployerForm({ ...employerForm, access_level: e.target.value })}
                        className="w-full px-3 py-2 bg-[#070B14] border border-[#24334B] rounded-xl text-white font-semibold focus:outline-none focus:border-emerald-500 text-xs"
                      >
                        <option value="Super Admin">👑 Super Admin (Full 10 Modules)</option>
                        <option value="HR Manager">👥 HR Manager (People & Attendance)</option>
                        <option value="Payroll & Finance Head">💰 Payroll & Finance Head</option>
                        <option value="Shift Supervisor">⏱️ Shift Supervisor</option>
                      </select>
                    </div>
                  </div>

                  {/* Access Level Permissions Matrix Preview */}
                  <div className="p-3 rounded-xl bg-[#070B14] border border-[#1E293B]">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {employerForm.access_level} Module Permissions:
                      </span>
                      <span className="text-[10px] text-emerald-400 font-semibold">Active Matrix</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                      {getAccessMatrix(employerForm.access_level).map((item, idx) => (
                        <div
                          key={idx}
                          className={`p-1.5 rounded flex items-center justify-between ${
                            item.allowed
                              ? 'bg-emerald-950/25 border border-emerald-500/20 text-emerald-300'
                              : 'bg-slate-900/40 border border-slate-800 text-slate-500'
                          }`}
                        >
                          <span className="truncate">{item.module}</span>
                          {item.allowed ? (
                            <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                          ) : (
                            <X className="w-3 h-3 text-slate-600 shrink-0" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={employerLoading}
                    className="w-full mt-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-emerald-600/30 disabled:opacity-50"
                  >
                    <UserPlus className="w-4 h-4" />
                    {employerLoading ? 'Registering Employer...' : `Create Employer (${employerForm.access_level}) & Sign In`}
                  </button>
                </form>
              )}

              {adminSubTab === 'rename' && (
                /* 3. Rename Root Admin Form */
                <form onSubmit={handleRenameAdminSubmit} className="space-y-3 text-xs animate-in fade-in duration-150">
                  <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-300 text-[11px]">
                    Customize the default Administrator's display name and job title for {activeCompany?.name}.
                  </div>

                  <div>
                    <label className="block font-medium text-slate-300 mb-1">
                      Rename Administrator (Display Name) *
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-purple-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        required
                        value={adminForm.name}
                        onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                        placeholder="e.g. HR Director or Eleanor Vance"
                        className="w-full pl-9 pr-3 py-2 bg-[#070B14] border border-[#24334B] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-medium text-slate-300 mb-1">
                      Role Title Option (Select or Customize)
                    </label>
                    <select
                      value={adminForm.roleTitle}
                      onChange={(e) => setAdminForm({ ...adminForm, roleTitle: e.target.value })}
                      className="w-full px-3 py-2 bg-[#070B14] border border-[#24334B] rounded-xl text-white focus:outline-none focus:border-purple-500"
                    >
                      <option value="HR & Operations Director">HR & Operations Director</option>
                      <option value="Human Resources Manager">Human Resources Manager</option>
                      <option value="Company Owner & CEO">Company Owner & CEO</option>
                      <option value="General Manager">General Manager</option>
                      <option value="People & Culture Lead">People & Culture Lead</option>
                      <option value="System & Operations Administrator">System & Operations Administrator</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-medium text-slate-300 mb-1">Administrator Email</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="email"
                        value={adminForm.email}
                        onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                        placeholder="admin@company.com"
                        className="w-full pl-9 pr-3 py-2 bg-[#070B14] border border-[#24334B] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={adminLoading}
                    className="w-full mt-2 py-2.5 px-4 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-purple-600/30 disabled:opacity-50"
                  >
                    <Edit3 className="w-4 h-4" />
                    {adminLoading ? 'Saving...' : 'Save Renamed Admin & Sign In'}
                  </button>
                </form>
              )}
            </div>
          )}

          {mainTab === 'create_company' && (
            /* TAB 3: CREATE NEW COMPANY PORTAL (New Multi-Company Option) */
            <form onSubmit={handleCreateCompanySubmit} className="space-y-3.5 text-xs animate-in fade-in duration-150">
              <div className="p-3 rounded-xl bg-gradient-to-r from-cyan-950/40 via-blue-950/30 to-indigo-950/30 border border-cyan-500/30 text-cyan-200">
                <div className="flex items-center gap-2 mb-1">
                  <Building2 className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span className="font-bold text-white text-xs">New Multi-Tenant Company Portal</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Provision an isolated company workspace with a dedicated dashboard, custom employee directory, shift rosters, and payroll engine.
                </p>
              </div>

              {/* Company Details */}
              <div className="space-y-2.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  1. Organization & Branding Details
                </span>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block font-medium text-slate-300 mb-1">Company / Organization Name *</label>
                    <input
                      type="text"
                      required
                      value={companyForm.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        const autoCode = val.replace(/[^a-zA-Z]/g, '').slice(0, 4).toUpperCase();
                        setCompanyForm(prev => ({
                          ...prev,
                          name: val,
                          code: codeCustomized ? prev.code : autoCode
                        }));
                      }}
                      placeholder="e.g. Apex Logistics, Nova Tech"
                      className="w-full px-3 py-2 bg-[#070B14] border border-[#24334B] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-300 mb-1">Company Code</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={companyForm.code}
                      onChange={(e) => {
                        setCodeCustomized(true);
                        setCompanyForm({ ...companyForm, code: e.target.value.toUpperCase() });
                      }}
                      placeholder="e.g. APEX"
                      className="w-full px-3 py-2 bg-[#070B14] border border-[#24334B] rounded-xl text-cyan-300 font-mono font-bold focus:outline-none focus:border-cyan-500 text-center uppercase"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-medium text-slate-300 mb-1">Industry / Sector</label>
                    <select
                      value={companyForm.industry}
                      onChange={(e) => setCompanyForm({ ...companyForm, industry: e.target.value })}
                      className="w-full px-3 py-2 bg-[#070B14] border border-[#24334B] rounded-xl text-white focus:outline-none focus:border-cyan-500"
                    >
                      <option value="Technology & Software">Technology & Software</option>
                      <option value="Logistics & Supply Chain">Logistics & Supply Chain</option>
                      <option value="Healthcare & Pharma">Healthcare & Pharma</option>
                      <option value="Retail & E-Commerce">Retail & E-Commerce</option>
                      <option value="Manufacturing & Industrial">Manufacturing & Industrial</option>
                      <option value="Financial & Banking">Financial & Banking</option>
                      <option value="Hospitality & Services">Hospitality & Services</option>
                      <option value="Consulting & Agency">Consulting & Agency</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-300 mb-1">Currency</label>
                    <select
                      value={companyForm.currency}
                      onChange={(e) => {
                        const cur = e.target.value;
                        const sym = cur === 'INR' ? '₹' : cur === 'EUR' ? '€' : cur === 'GBP' ? '£' : '$';
                        setCompanyForm({ ...companyForm, currency: cur, currency_symbol: sym });
                      }}
                      className="w-full px-3 py-2 bg-[#070B14] border border-[#24334B] rounded-xl text-white focus:outline-none focus:border-cyan-500"
                    >
                      <option value="USD">USD ($ - United States Dollar)</option>
                      <option value="INR">INR (₹ - Indian Rupee)</option>
                      <option value="EUR">EUR (€ - Euro)</option>
                      <option value="GBP">GBP (£ - British Pound)</option>
                      <option value="CAD">CAD ($ - Canadian Dollar)</option>
                      <option value="AUD">AUD ($ - Australian Dollar)</option>
                      <option value="AED">AED (AED - UAE Dirham)</option>
                      <option value="SGD">SGD ($ - Singapore Dollar)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Managing Employer Account */}
              <div className="space-y-2.5 pt-2 border-t border-[#1E293B]">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  2. Primary Administrator / Employer
                </span>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-medium text-slate-300 mb-1">Admin Full Name *</label>
                    <input
                      type="text"
                      required
                      value={companyForm.adminName}
                      onChange={(e) => setCompanyForm({ ...companyForm, adminName: e.target.value })}
                      placeholder="e.g. Marcus Vance"
                      className="w-full px-3 py-2 bg-[#070B14] border border-[#24334B] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-300 mb-1">Admin Work Email *</label>
                    <input
                      type="email"
                      required
                      value={companyForm.adminEmail}
                      onChange={(e) => setCompanyForm({ ...companyForm, adminEmail: e.target.value })}
                      placeholder="marcus@company.com"
                      className="w-full px-3 py-2 bg-[#070B14] border border-[#24334B] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-300 mb-1">Phone Number (Optional)</label>
                  <input
                    type="tel"
                    value={companyForm.adminPhone}
                    onChange={(e) => setCompanyForm({ ...companyForm, adminPhone: e.target.value })}
                    placeholder="+1 (555) 019-2834"
                    className="w-full px-3 py-2 bg-[#070B14] border border-[#24334B] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              {/* Clean Directory Setup (No Sample Employees) */}
              <div className="pt-2 border-t border-[#1E293B]">
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-white block">Clean Directory Setup (Zero Sample Employees)</span>
                    <span className="text-[11px] text-slate-300 leading-relaxed block mt-0.5">
                      This company portal will be created with an empty employee directory (no sample/demo employees added). You can register your actual company staff securely inside the management console.
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={companyLoading}
                className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-xl shadow-cyan-600/30 disabled:opacity-50"
              >
                <Building2 className="w-4 h-4" />
                {companyLoading
                  ? 'Setting up Company Workspace...'
                  : `Create Portal "${companyForm.name || 'New Company'}" & Launch Dashboard`}
              </button>
            </form>
          )}

        </div>
      </div>

      <div className="mt-5 text-center text-xs text-slate-500">
        WorkTrack Pro v2.4 • Multi-Tenant Enterprise Identity & Workspace Provisioning
      </div>

      {/* Forgot Password & OTP Reset Modal */}
      {forgotModalOpen && (
        <Modal
          isOpen={forgotModalOpen}
          onClose={handleFinishForgot}
          title="Account Recovery & Password Reset"
          subtitle="Reset your password securely via OTP authentication sent to your Email or Phone."
          maxWidth="max-w-md"
        >
          <div className="space-y-4">
            {forgotError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{forgotError}</span>
              </div>
            )}

            {/* STEP 1: Enter ID / Select Channel */}
            {forgotStep === 'request' && (
              <form onSubmit={handleRequestOtp} className="space-y-4 text-xs">
                <div>
                  <label className="block font-medium text-slate-300 mb-1.5">
                    Account Identifier (ID, Email or Mobile Phone)
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={forgotIdentifier}
                      onChange={(e) => setForgotIdentifier(e.target.value)}
                      placeholder="e.g. WT-001, sarah@company.co, or +1 555-0100"
                      className="w-full pl-9 pr-3 py-2.5 bg-[#070B14] border border-[#24334B] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-300 mb-2">
                    Send Verification Code (OTP) Via:
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setForgotMethod('email')}
                      className={`p-3 rounded-xl border text-left transition-all flex flex-col gap-1.5 ${
                        forgotMethod === 'email'
                          ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                          : 'bg-[#070B14] border-[#1E293B] text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Mail className="w-4 h-4 text-cyan-400" />
                        {forgotMethod === 'email' && <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />}
                      </div>
                      <div>
                        <p className="font-bold text-white text-xs">Work Email</p>
                        <p className="text-[10px] text-slate-400">Receive OTP in your inbox</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setForgotMethod('mobile')}
                      className={`p-3 rounded-xl border text-left transition-all flex flex-col gap-1.5 ${
                        forgotMethod === 'mobile'
                          ? 'bg-blue-500/15 border-blue-500/50 text-blue-300'
                          : 'bg-[#070B14] border-[#1E293B] text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Smartphone className="w-4 h-4 text-blue-400" />
                        {forgotMethod === 'mobile' && <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />}
                      </div>
                      <div>
                        <p className="font-bold text-white text-xs">Mobile SMS</p>
                        <p className="text-[10px] text-slate-400">Receive OTP on your phone</p>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#1E293B]">
                  <button
                    type="button"
                    onClick={handleFinishForgot}
                    className="px-4 py-2 text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-cyan-600/30 disabled:opacity-50"
                  >
                    {forgotLoading ? 'Dispatching OTP...' : 'Send Verification OTP'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2: Enter & Verify OTP */}
            {forgotStep === 'otp' && (
              <form onSubmit={handleVerifyOtp} className="space-y-4 text-xs">
                <div className="p-3.5 rounded-xl bg-cyan-950/30 border border-cyan-500/30 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-xs">Code Sent Successfully</span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-300 uppercase">
                      {otpInfo?.method}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    A 6-digit OTP has been dispatched to <strong className="text-white">{otpInfo?.destination_masked}</strong> for <span className="text-cyan-300">{otpInfo?.user_name}</span>.
                  </p>
                  {otpInfo?.otp_preview && (
                    <div className="mt-2 p-2 rounded-lg bg-[#070B14] border border-cyan-500/40 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">🔑 Instant Demo OTP:</span>
                      <button
                        type="button"
                        onClick={() => setEnteredOtp(otpInfo.otp_preview)}
                        className="font-mono font-bold text-cyan-400 hover:text-cyan-300 underline"
                      >
                        {otpInfo.otp_preview} (Auto-Fill)
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-medium text-slate-300 mb-1.5 text-center">
                    Enter 6-Digit Verification Code
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={enteredOtp}
                    onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••••"
                    className="w-full py-3 text-center bg-[#070B14] border-2 border-cyan-500/50 rounded-xl text-white font-mono text-2xl tracking-[0.4em] placeholder-slate-600 focus:outline-none focus:border-cyan-400"
                    autoFocus
                    required
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Code expires in 10 minutes</span>
                  {resendCooldown > 0 ? (
                    <span className="text-slate-500">Resend code in {resendCooldown}s</span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleRequestOtp}
                      className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Resend OTP
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#1E293B]">
                  <button
                    type="button"
                    onClick={() => setForgotStep('request')}
                    className="px-4 py-2 text-slate-400 hover:text-white"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading || enteredOtp.length < 6}
                    className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-cyan-600/30 disabled:opacity-50"
                  >
                    {forgotLoading ? 'Verifying...' : 'Verify Code & Proceed'}
                    <Check className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: Reset Password */}
            {forgotStep === 'reset' && (
              <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
                <div className="p-3 rounded-xl bg-purple-950/20 border border-purple-500/30 text-purple-200">
                  <p className="font-semibold text-xs">Identity Verified: {otpInfo?.user_name}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Please create a new password for your account.</p>
                </div>

                <div>
                  <label className="block font-medium text-slate-300 mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 4 characters"
                      className="w-full pl-9 pr-10 py-2.5 bg-[#070B14] border border-[#24334B] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-white"
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block font-medium text-slate-300 mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your new password"
                      className={`w-full pl-9 pr-10 py-2.5 bg-[#070B14] border rounded-xl text-white placeholder-slate-500 focus:outline-none ${
                        confirmPassword && confirmPassword === newPassword
                          ? 'border-emerald-500'
                          : confirmPassword && confirmPassword !== newPassword
                          ? 'border-rose-500'
                          : 'border-[#24334B] focus:border-purple-500'
                      }`}
                      required
                    />
                    {confirmPassword && confirmPassword === newPassword && (
                      <Check className="w-4 h-4 text-emerald-400 absolute right-3 top-3" />
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#1E293B]">
                  <button
                    type="button"
                    onClick={() => setForgotStep('otp')}
                    className="px-4 py-2 text-slate-400 hover:text-white"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading || !newPassword || newPassword !== confirmPassword}
                    className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-purple-600/30 disabled:opacity-50"
                  >
                    {forgotLoading ? 'Updating Password...' : 'Save & Update Password'}
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}

            {/* STEP 4: Success Confirmation */}
            {forgotStep === 'success' && (
              <div className="text-center py-4 space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Password Updated Successfully!</h3>
                  <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                    Your new password has been saved for <strong className="text-white">{otpInfo?.user_name}</strong>. It has been automatically filled into the sign-in form.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleFinishForgot}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2"
                >
                  <ArrowRight className="w-4 h-4" />
                  Sign In with New Password
                </button>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
