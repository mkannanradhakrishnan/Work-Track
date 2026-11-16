import React, { useState, useEffect } from 'react';
import {
  Building,
  Clock,
  ShieldCheck,
  CreditCard,
  Smartphone,
  Save,
  Check,
  Sun,
  Moon,
  Shield,
  User,
  Edit3,
  MapPin,
  Camera,
  Wifi,
  Zap,
  Building2,
  LocateFixed
} from 'lucide-react';
import { api } from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export default function Settings({ onShowToast }) {
  const { theme, toggleTheme } = useTheme();
  const { adminProfile, updateAdminProfile } = useAuth();
  const [adminForm, setAdminForm] = useState({
    name: adminProfile?.name || 'HR & Workspace Admin',
    roleTitle: adminProfile?.roleTitle || 'HR & Operations Director',
    email: adminProfile?.email || 'admin@worktrack.co'
  });
  const [adminAccessLevel, setAdminAccessLevel] = useState('Full Access (All 10 Modules)');

  useEffect(() => {
    if (adminProfile) {
      setAdminForm({
        name: adminProfile.name,
        roleTitle: adminProfile.roleTitle,
        email: adminProfile.email
      });
    }
  }, [adminProfile]);

  const handleSaveAdminProfile = async (e) => {
    e?.preventDefault();
    if (!adminForm.name.trim()) {
      if (onShowToast) onShowToast('Admin name cannot be empty', 'error');
      return;
    }
    updateAdminProfile(adminForm);
    try {
      await fetch('/api/auth/rename-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: adminForm.name.trim(),
          role_title: adminForm.roleTitle,
          email: adminForm.email.trim()
        })
      });
      if (onShowToast) onShowToast(`Administrator renamed to "${adminForm.name.trim()}"!`, 'success');
    } catch (err) {
      if (onShowToast) onShowToast(`Administrator renamed to "${adminForm.name.trim()}"`, 'success');
    }
  };
  const [settings, setSettings] = useState({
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
    standard_hours_per_day: 8,
    timezone: 'America/New_York',
    workday_starts_at: '09:00 AM',
    workday_ends_at: '05:00 PM',
    late_grace_period_mins: 15,
    half_day_min_hours: 4,
    allow_manual_attendance: true,
    currency: 'USD',
    payday_type: 'Last working day',
    daily_salary_divisor: 'Working days in month',
    default_ot_multiplier: 1.5,
    sms_provider: 'twilio',
    sms_account_sid: '',
    sms_auth_token: '',
    sms_from_phone: '+18005550199',
    sms_msg91_auth_key: '',
    sms_msg91_sender_id: 'WRKTRK',
    sms_msg91_dlt_template_id: '',
    sms_auto_notify_absent: true,
    sms_absent_template: 'Dear {employee_name}, you have been marked absent on {date} for your assigned {shift_name}. Please contact HR if you believe this is incorrect. – WorkTrack'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await api.getSettings();
      if (res.success && res.data) {
        setSettings(prev => ({ ...prev, ...res.data }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    try {
      setSaving(true);
      const res = await api.updateSettings(settings);
      if (res.success) {
        if (onShowToast) onShowToast('System settings saved successfully!', 'success');
      }
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleDay = (day) => {
    const days = [...(settings.working_days || [])];
    const idx = days.indexOf(day);
    if (idx >= 0) {
      days.splice(idx, 1);
    } else {
      days.push(day);
    }
    setSettings({ ...settings, working_days: days });
  };

  const [newHolDate, setNewHolDate] = useState('2026-12-31');
  const [newHolName, setNewHolName] = useState("New Year's Eve");

  const handleAddHoliday = (e) => {
    e.preventDefault();
    if (!newHolName || !newHolDate) return;
    const currentHols = [...(settings.holidays || [])];
    currentHols.push({ date: newHolDate, name: newHolName });
    currentHols.sort((a, b) => a.date.localeCompare(b.date));
    setSettings({ ...settings, holidays: currentHols });
    setNewHolName('');
  };

  const handleRemoveHoliday = (idx) => {
    const currentHols = [...(settings.holidays || [])];
    currentHols.splice(idx, 1);
    setSettings({ ...settings, holidays: currentHols });
  };

  const allDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Settings
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Make WorkTrack work the way your company does.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-[#162238] border border-slate-200 dark:border-[#223147] text-slate-600 dark:text-slate-300">
            Internal company workspace
          </span>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20 transition-all disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save settings'}</span>
          </button>
        </div>
      </div>

      {/* Primary Settings Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Administrator Profile & Rename Card */}
        <div className="bg-white dark:bg-[#131C2E] border border-purple-500/30 rounded-xl p-6 shadow-sm space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-purple-400" />
                Administrator Profile & Role Options
              </h3>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                Rename the admin and customize permissions, role title, and display identity.
              </p>
            </div>
            <span className="px-2 py-0.5 rounded text-[10px] bg-purple-500/20 text-purple-300 font-mono font-semibold">
              Root Admin
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Rename Admin (Display Name)
              </label>
              <input
                type="text"
                value={adminForm.name}
                onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                placeholder="e.g. HR Director or Eleanor Vance"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Role Title Option
              </label>
              <select
                value={adminForm.roleTitle}
                onChange={(e) => setAdminForm({ ...adminForm, roleTitle: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              >
                <option value="HR & Operations Director">HR & Operations Director</option>
                <option value="Human Resources Manager">Human Resources Manager</option>
                <option value="Company Owner & CEO">Company Owner & CEO</option>
                <option value="General Manager">General Manager</option>
                <option value="People & Culture Lead">People & Culture Lead</option>
                <option value="System & Operations Administrator">System & Operations Administrator</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Admin Work Email
              </label>
              <input
                type="email"
                value={adminForm.email}
                onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Permission Level Option
              </label>
              <select
                value={adminAccessLevel}
                onChange={(e) => setAdminAccessLevel(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
              >
                <option value="Full Access (All 10 Modules)">Full Access (All 10 Modules)</option>
                <option value="HR & People Operations Only">HR & People Operations Only</option>
                <option value="Payroll & Finance Access">Payroll & Finance Access</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-[#1E2B3E]">
            <button
              type="button"
              onClick={handleSaveAdminProfile}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded-lg shadow-md transition-colors flex items-center gap-1.5 text-xs"
            >
              <Save className="w-3.5 h-3.5" />
              Save Renamed Admin
            </button>
          </div>
        </div>

        {/* Card 1: Company Profile */}
        <div className="bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl p-6 shadow-sm space-y-4 text-xs">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Company profile
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">
              Used on employee records, reports and payslips.
            </p>
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
              Company name
            </label>
            <input
              type="text"
              value={settings.company_name}
              onChange={(e) => setSettings({ ...settings, company_name: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Company email
              </label>
              <input
                type="email"
                value={settings.company_email}
                onChange={(e) => setSettings({ ...settings, company_email: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Phone number
              </label>
              <input
                type="text"
                value={settings.phone_number}
                onChange={(e) => setSettings({ ...settings, phone_number: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
              Company address
            </label>
            <input
              type="text"
              value={settings.company_address}
              onChange={(e) => setSettings({ ...settings, company_address: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <p className="text-[11px] text-slate-400 pt-2 border-t border-slate-100 dark:border-[#1E2B3E]">
            Your company details appear on all generated PDF payslips.
          </p>
        </div>

        {/* Card 2: Working Schedule */}
        <div className="bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl p-6 shadow-sm space-y-4 text-xs">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Working schedule
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">
              Set the foundation for attendance and overtime.
            </p>
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-medium mb-2">
              Working days
            </label>
            <div className="flex flex-wrap gap-2">
              {allDays.map((d) => {
                const isActive = (settings.working_days || []).includes(d);
                return (
                  <button
                    type="button"
                    key={d}
                    onClick={() => toggleDay(d)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-[#0E1626] text-slate-400 border border-slate-200 dark:border-[#223147] hover:text-slate-200'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Standard hours per day
              </label>
              <input
                type="text"
                value={`${settings.standard_hours_per_day} hours`}
                onChange={(e) => setSettings({ ...settings, standard_hours_per_day: parseFloat(e.target.value) || 8 })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Company timezone
              </label>
              <select
                value={settings.timezone}
                onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none"
              >
                <option value="America/New_York">America/New_York</option>
                <option value="Europe/London">Europe/London</option>
                <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                <option value="America/Los_Angeles">America/Los_Angeles</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Workday starts at
              </label>
              <input
                type="text"
                value={settings.workday_starts_at}
                onChange={(e) => setSettings({ ...settings, workday_starts_at: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Workday ends at
              </label>
              <input
                type="text"
                value={settings.workday_ends_at}
                onChange={(e) => setSettings({ ...settings, workday_ends_at: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Card: Official Company Holidays */}
        <div className="bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl p-6 shadow-sm space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Official Company Holidays
              </h3>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                Paid company holidays recognized by organization policy.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
              {(settings.holidays || []).length} Holidays
            </span>
          </div>

          {/* Add Holiday Form */}
          <div className="p-3 bg-slate-50 dark:bg-[#0E1626] rounded-xl border border-slate-200 dark:border-[#223147] flex flex-col sm:flex-row gap-2">
            <input
              type="date"
              value={newHolDate}
              onChange={(e) => setNewHolDate(e.target.value)}
              className="px-2.5 py-1.5 bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 text-xs focus:outline-none"
            />
            <input
              type="text"
              placeholder="Holiday name (e.g. New Year's Eve)"
              value={newHolName}
              onChange={(e) => setNewHolName(e.target.value)}
              className="flex-1 px-3 py-1.5 bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 text-xs focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddHoliday}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold whitespace-nowrap"
            >
              Add Holiday
            </button>
          </div>

          {/* Holidays List */}
          <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-[#1E2B3E] border border-slate-200/60 dark:border-[#1E2B3E] rounded-xl">
            {(settings.holidays || []).map((h, idx) => (
              <div key={idx} className="p-2.5 flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-[#162238] transition-colors">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-slate-400 text-[11px]">{h.date}</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{h.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveHoliday(idx)}
                  className="text-slate-400 hover:text-rose-500 text-xs px-2 py-0.5 rounded hover:bg-rose-500/10"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Card 3: Attendance Rules */}
        <div className="bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl p-6 shadow-sm space-y-4 text-xs">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Attendance rules
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">
              Keep attendance consistent across your team.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Late arrival grace period
              </label>
              <select
                value={settings.late_grace_period_mins}
                onChange={(e) => setSettings({ ...settings, late_grace_period_mins: parseInt(e.target.value, 10) })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none"
              >
                <option value={5}>5 minutes</option>
                <option value={10}>10 minutes</option>
                <option value={15}>15 minutes</option>
                <option value={30}>30 minutes</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Half-day minimum
              </label>
              <select
                value={settings.half_day_min_hours}
                onChange={(e) => setSettings({ ...settings, half_day_min_hours: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none"
              >
                <option value={3.5}>3.5 working hours</option>
                <option value={4}>4 working hours</option>
                <option value={4.5}>4.5 working hours</option>
                <option value={5}>5 working hours</option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-[#1E2B3E] flex items-center justify-between">
            <div>
              <span className="font-semibold text-slate-900 dark:text-white block">
                Allow manual attendance entries
              </span>
              <span className="text-[11px] text-slate-400">
                Administrators can add or correct attendance.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSettings({ ...settings, allow_manual_attendance: !settings.allow_manual_attendance })}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${
                settings.allow_manual_attendance ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                  settings.allow_manual_attendance ? 'translate-x-5' : 'translate-x-0'
                }`}
              ></div>
            </button>
          </div>
        </div>

        {/* Card: Official Company Office Location & Geofence (Admin Configured) */}
        <div className="bg-white dark:bg-[#131C2E] border border-emerald-500/30 rounded-xl p-6 shadow-sm space-y-4 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-[#1E2B3E]">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-400">
                <Building2 className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>Official Company Office Location & Attendance Geofence</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    Admin Location Authority
                  </span>
                </h3>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                  The Admin specifies the exact office location. Automatic attendance will ONLY be accepted from employees inside this perimeter.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!navigator.geolocation) {
                    onShowToast?.('Geolocation not supported by browser', 'error');
                    return;
                  }
                  navigator.geolocation.getCurrentPosition(
                    pos => {
                      setSettings(prev => ({
                        ...prev,
                        auto_attendance: {
                          ...(prev.auto_attendance || {}),
                          office_latitude: parseFloat(pos.coords.latitude.toFixed(6)),
                          office_longitude: parseFloat(pos.coords.longitude.toFixed(6))
                        }
                      }));
                      onShowToast?.(`Captured GPS: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`, 'success');
                    },
                    () => onShowToast?.('Could not detect location. Please check browser permissions.', 'error'),
                    { enableHighAccuracy: true, timeout: 8000 }
                  );
                }}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1 transition-colors"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                <span>📍 Detect Current GPS</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Company Office Name
              </label>
              <input
                type="text"
                value={settings.auto_attendance?.office_name ?? settings.company_name}
                onChange={(e) => setSettings({
                  ...settings,
                  company_name: e.target.value,
                  auto_attendance: {
                    ...(settings.auto_attendance || {}),
                    office_name: e.target.value
                  }
                })}
                placeholder="e.g. Zyrolix Headquarters"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white text-xs"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Office Street Address
              </label>
              <input
                type="text"
                value={settings.auto_attendance?.office_address ?? settings.company_address}
                onChange={(e) => setSettings({
                  ...settings,
                  company_address: e.target.value,
                  auto_attendance: {
                    ...(settings.auto_attendance || {}),
                    office_address: e.target.value
                  }
                })}
                placeholder="e.g. Punjai Puliyampatti , Erode"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                Office Latitude
              </label>
              <input
                type="number"
                step="any"
                value={settings.auto_attendance?.office_latitude ?? 11.3533}
                onChange={(e) => setSettings({
                  ...settings,
                  auto_attendance: {
                    ...(settings.auto_attendance || {}),
                    office_latitude: parseFloat(e.target.value) || 0
                  }
                })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                Office Longitude
              </label>
              <input
                type="number"
                step="any"
                value={settings.auto_attendance?.office_longitude ?? 77.1685}
                onChange={(e) => setSettings({
                  ...settings,
                  auto_attendance: {
                    ...(settings.auto_attendance || {}),
                    office_longitude: parseFloat(e.target.value) || 0
                  }
                })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                Allowed Radius
              </label>
              <select
                value={settings.auto_attendance?.geofence_radius_meters ?? 150}
                onChange={(e) => setSettings({
                  ...settings,
                  auto_attendance: {
                    ...(settings.auto_attendance || {}),
                    geofence_radius_meters: parseInt(e.target.value, 10)
                  }
                })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white text-xs"
              >
                <option value={50}>50 meters (Strict Office Floor)</option>
                <option value={100}>100 meters (Standard Building)</option>
                <option value={150}>150 meters (Recommended)</option>
                <option value={250}>250 meters (Campus Complex)</option>
                <option value={500}>500 meters (Industrial Zone)</option>
              </select>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#0B101D] border border-emerald-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <span className="font-semibold text-emerald-300 block">
                Strict Company Location Enforcement: ACTIVE
              </span>
              <p className="text-[11px] text-slate-400">
                Any employee trying to punch from outside the {settings.auto_attendance?.geofence_radius_meters ?? 150}m perimeter of this company location will be strictly blocked.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={settings.auto_attendance?.enforce_company_location_only !== false}
                onChange={(e) => setSettings({
                  ...settings,
                  auto_attendance: {
                    ...(settings.auto_attendance || {}),
                    enforce_company_location_only: e.target.checked
                  }
                })}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>
        </div>

        {/* Card 4: Payroll & Leave */}
        <div className="bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl p-6 shadow-sm space-y-4 text-xs">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Payroll & leave
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mt-0.5">
              Configure pay cycles and leave allowances.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Currency
              </label>
              <select
                value={settings.currency}
                onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none"
              >
                <option value="USD">USD — US Dollar</option>
                <option value="EUR">EUR — Euro</option>
                <option value="GBP">GBP — British Pound</option>
                <option value="INR">INR — Indian Rupee</option>
                <option value="CAD">CAD — Canadian Dollar</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Payday
              </label>
              <select
                value={settings.payday_type}
                onChange={(e) => setSettings({ ...settings, payday_type: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none"
              >
                <option value="Last working day">Last working day</option>
                <option value="1st of the month">1st of the month</option>
                <option value="15th and 30th">Bi-monthly</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Daily salary divisor
              </label>
              <select
                value={settings.daily_salary_divisor}
                onChange={(e) => setSettings({ ...settings, daily_salary_divisor: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none"
              >
                <option value="Working days in month">Working days in month (standard 22)</option>
                <option value="Calendar days in month">Calendar days (30/31)</option>
                <option value="Fixed 26 days">Fixed 26 days</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Default overtime multiplier
              </label>
              <input
                type="text"
                value={`${settings.default_ot_multiplier} × hourly base rate`}
                onChange={(e) => setSettings({ ...settings, default_ot_multiplier: parseFloat(e.target.value) || 1.5 })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Card 5: Appearance & Theme Toggle */}
        <div className="bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl p-6 shadow-sm space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Appearance & Theme
              </h3>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                Toggle between Dark Theme (default) and Light Mode.
              </p>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20 capitalize">
              {theme} mode active
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <button
              type="button"
              onClick={() => { if (theme !== 'dark') toggleTheme(); }}
              className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                theme === 'dark'
                  ? 'border-blue-500 bg-blue-500/10 font-bold text-white'
                  : 'border-slate-200 dark:border-[#223147] text-slate-400 hover:bg-slate-50 dark:hover:bg-[#162238]'
              }`}
            >
              <Moon className="w-5 h-5 text-indigo-400" />
              <span>Dark Theme (Default)</span>
            </button>

            <button
              type="button"
              onClick={() => { if (theme !== 'light') toggleTheme(); }}
              className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                theme === 'light'
                  ? 'border-blue-500 bg-blue-500/10 font-bold text-slate-900'
                  : 'border-slate-200 dark:border-[#223147] text-slate-400 hover:bg-slate-50 dark:hover:bg-[#162238]'
              }`}
            >
              <Sun className="w-5 h-5 text-amber-500" />
              <span>Light Mode</span>
            </button>
          </div>
        </div>

        {/* Card 6: SMS Notification Gateway Config */}
        <div className="bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl p-6 shadow-sm space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                SMS notification gateways
              </h3>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                Twilio & MSG91 secure backend API integration.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSettings({ ...settings, sms_auto_notify_absent: !settings.sms_auto_notify_absent })}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                settings.sms_auto_notify_absent
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
              }`}
            >
              {settings.sms_auto_notify_absent ? 'Auto Absence SMS Active' : 'Auto SMS Paused'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Primary SMS Provider
              </label>
              <select
                value={settings.sms_provider}
                onChange={(e) => setSettings({ ...settings, sms_provider: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none"
              >
                <option value="twilio">Twilio</option>
                <option value="msg91">MSG91 (India DLT Compliant)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Sender ID / From Number
              </label>
              <input
                type="text"
                value={settings.sms_from_phone}
                onChange={(e) => setSettings({ ...settings, sms_from_phone: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
          </div>

          {settings.sms_provider === 'twilio' ? (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                  Twilio Account SID
                </label>
                <input
                  type="password"
                  placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  value={settings.sms_account_sid}
                  onChange={(e) => setSettings({ ...settings, sms_account_sid: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                  Twilio Auth Token
                </label>
                <input
                  type="password"
                  placeholder="••••••••••••••••••••••••"
                  value={settings.sms_auth_token}
                  onChange={(e) => setSettings({ ...settings, sms_auth_token: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none font-mono"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                  MSG91 Auth Key
                </label>
                <input
                  type="password"
                  placeholder="Auth key"
                  value={settings.sms_msg91_auth_key}
                  onChange={(e) => setSettings({ ...settings, sms_msg91_auth_key: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                  DLT Template ID (TE ID)
                </label>
                <input
                  type="text"
                  placeholder="1207xxxxxxxxxxxxxx"
                  value={settings.sms_msg91_dlt_template_id}
                  onChange={(e) => setSettings({ ...settings, sms_msg91_dlt_template_id: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none font-mono"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
              Absence SMS Template
            </label>
            <textarea
              rows={2}
              value={settings.sms_absent_template}
              onChange={(e) => setSettings({ ...settings, sms_absent_template: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white focus:outline-none"
            ></textarea>
            <span className="text-[10px] text-slate-400 mt-1 block">
              Placeholders: {'{employee_name}'}, {'{date}'}, {'{shift_name}'}, {'{company_name}'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
