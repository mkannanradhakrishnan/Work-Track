import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, apiUrl, parseJsonSafe } from '../services/api';
import Modal from '../components/Modal';
import {
  User,
  Shield,
  Lock,
  ArrowRight,
  AlertCircle,
  Mail,
  BadgeCheck,
  CheckCircle2,
  Info,
  KeyRound,
  Check,
  Phone,
  Briefcase,
  Building2,
  Globe,
  Coins,
  Layers,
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
    adminProfile,
    companies,
    companiesLoaded,
    activeCompany,
    createCompanyPortal
  } = useAuth();

  const [mainTab, setMainTab] = useState('employee'); // 'employee' | 'admin' | 'create_company'
  const [hasInitializedTab, setHasInitializedTab] = useState(false);

  // If no company portal exists initially, focus "+ New Portal" first
  useEffect(() => {
    if (companiesLoaded && !hasInitializedTab) {
      if (companies.length === 0) {
        setMainTab('create_company');
      }
      setHasInitializedTab(true);
    }
  }, [companiesLoaded, companies.length, hasInitializedTab]);

  // Employee Login form state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Employer / Admin Login state (fixed password on backend)
  const [adminIdentifier, setAdminIdentifier] = useState(adminProfile?.email || 'admin@worktrack.co');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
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

  // Handle Employee Login with strict credential verification
  const handleEmployeeLogin = async (e) => {
    e?.preventDefault();
    if (!identifier.trim()) {
      setError('Please enter your Employee ID, Email, or Phone number.');
      return;
    }
    if (!password) {
      setError('Please enter your PIN / Password.');
      return;
    }
    setLoading(true);
    setError('');

    const cleanId = identifier.trim().toLowerCase();

    try {
      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: cleanId, password })
      });
      const data = await parseJsonSafe(res);
      if (res.ok && data?.success && data?.user) {
        if (data.user.role === 'admin') {
          loginAsAdmin(data.user);
        } else {
          loginAsEmployee(data.user);
        }
        onShowToast?.(`Welcome back, ${data.user.name}!`);
        setLoading(false);
        return;
      }
      setError(data?.error || `Invalid credentials for "${identifier}".`);
      setLoading(false);
      return;
    } catch (err) {
      console.warn('Auth route unavailable', err);
      setError('Authentication server is unreachable. Please ensure the backend server is running.');
      setLoading(false);
    }
  };

  // Handle Employer & Admin Sign In with fixed password verification
  const handleAdminLogin = async (e) => {
    e?.preventDefault();
    if (!adminIdentifier.trim()) {
      setError('Please enter your Employer or Administrator email.');
      return;
    }
    if (!adminPassword) {
      setError('Please enter your fixed administrator password.');
      return;
    }
    setAdminLoading(true);
    setError('');

    try {
      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: adminIdentifier.trim(),
          password: adminPassword,
          role: 'admin'
        })
      });
      const data = await parseJsonSafe(res);
      if (res.ok && data?.success && data?.user) {
        loginAsAdmin({
          ...data.user,
          company_id: activeCompany?.id,
          company_name: activeCompany?.name
        });
        onShowToast?.(`Welcome back, ${data.user.name || 'Administrator'}!`);
      } else {
        setError(data?.error || 'Invalid administrator/employer credentials.');
      }
    } catch (err) {
      setError('Authentication server is unreachable. Please ensure the backend server is running.');
    } finally {
      setAdminLoading(false);
    }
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
        if (otpInfo?.user_id === 'admin-01' || otpInfo?.user_id?.startsWith('emp-')) {
          setAdminPassword(newPassword);
        } else {
          setPassword(newPassword);
          if (otpInfo?.user_id) setIdentifier(otpInfo.user_id);
        }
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
          {companiesLoaded && companies.length === 0 && mainTab !== 'create_company' && (
            <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-between gap-2">
              <span>No company portal exists yet. Create your first company portal to get started.</span>
              <button
                type="button"
                onClick={() => { setMainTab('create_company'); setError(''); }}
                className="px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold shrink-0"
              >
                + New Portal
              </button>
            </div>
          )}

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
                      placeholder="e.g. WT-001 or employee@company.co"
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
            /* TAB 2: EMPLOYER & ADMIN SIGN IN (Fixed Password Authentication) */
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
                  Complete administrative access to workforce analytics, employee directory, shift scheduling, overtime approvals, and monthly payroll.
                </p>
              </div>

              <form onSubmit={handleAdminLogin} className="space-y-3 text-xs">
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Employer / Admin Email</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={adminIdentifier}
                      onChange={(e) => setAdminIdentifier(e.target.value)}
                      placeholder="admin@worktrack.co"
                      className="w-full pl-9 pr-3 py-2.5 bg-[#070B14] border border-[#24334B] rounded-xl text-white focus:outline-none focus:border-purple-500 font-mono text-xs"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-medium text-slate-300">Fixed Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotModalOpen(true);
                        setForgotStep('request');
                        setForgotIdentifier(adminIdentifier || 'admin@worktrack.co');
                        setForgotError('');
                      }}
                      className="text-[11px] text-purple-400 hover:text-purple-300 font-semibold underline underline-offset-2 flex items-center gap-1 transition-colors"
                    >
                      <KeyRound className="w-3 h-3" />
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type={showAdminPassword ? 'text' : 'password'}
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Enter fixed administrator password"
                      className="w-full pl-9 pr-10 py-2.5 bg-[#070B14] border border-[#24334B] rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPassword(!showAdminPassword)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-200"
                    >
                      {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Enter your fixed administrator/employer password (or reset via Forgot Password).
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={adminLoading}
                  className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-purple-600/30 disabled:opacity-50"
                >
                  {adminLoading ? 'Verifying Credentials...' : `Sign In as ${adminProfile?.name?.split(' ')[0] || 'Admin'}`}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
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
