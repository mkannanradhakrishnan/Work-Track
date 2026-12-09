import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiUrl } from '../services/api';
import { User, Shield, Lock, ArrowRight, CheckCircle2, AlertCircle, Building2, Sparkles, X } from 'lucide-react';

export default function LoginModal({ isOpen, onClose, onShowToast }) {
  const { loginAsAdmin, loginAsEmployee } = useAuth();
  const [tab, setTab] = useState('employee'); // 'employee' | 'admin'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('1234');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [quickEmployees, setQuickEmployees] = useState([]);

  useEffect(() => {
    if (isOpen) {
      setError('');
      // Fetch quick demo employees
      fetch(apiUrl('/api/auth/quick-employees'))
        .then(res => res.json())
        .then(data => {
          if (data.success && data.employees) {
            setQuickEmployees(data.employees.slice(0, 8));
          }
        })
        .catch(err => console.error('Failed to load quick employees', err));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleEmployeeSubmit = async (e) => {
    e?.preventDefault();
    if (!identifier.trim()) {
      setError('Please enter your Employee ID, Email, or Phone number.');
      return;
    }
    setLoading(true);
    setError('');

    const cleanId = identifier.trim().toLowerCase();

    // 1. Try /api/auth/login
    try {
      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: cleanId, password })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.user) {
          loginAsEmployee(data.user);
          onShowToast?.(`Welcome back, ${data.user.name}!`);
          onClose?.();
          setLoading(false);
          return;
        }
      }
    } catch (e) {
      console.warn('Auth login fallback to /api/employees', e);
    }

    // 2. Fallback to /api/employees
    try {
      const res = await fetch(apiUrl('/api/employees'));
      if (res.ok) {
        const data = await res.json();
        const list = data.data || [];
        const match = list.find(emp =>
          emp.id?.toLowerCase() === cleanId ||
          emp.email?.toLowerCase() === cleanId ||
          (emp.phone && emp.phone.replace(/\D/g, '') === cleanId.replace(/\D/g, '')) ||
          emp.full_name?.toLowerCase().includes(cleanId)
        );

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
            status: match.status
          });
          onShowToast?.(`Welcome back, ${match.full_name}!`);
          onClose?.();
          setLoading(false);
          return;
        }
      }
    } catch (err) {
      console.warn(err);
    }

    setError(`No employee found matching "${identifier}".`);
    setLoading(false);
  };

  const handleQuickSelect = (emp) => {
    loginAsEmployee(emp);
    onShowToast?.(`Signed in as ${emp.full_name} (${emp.id})`);
    onClose?.();
  };

  const handleAdminSubmit = (e) => {
    e?.preventDefault();
    loginAsAdmin();
    onShowToast?.('Logged in as Administrator (Alex Morgan)');
    onClose?.();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#101827] border border-[#1E293B] text-slate-100 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden relative">
        {/* Close Button if user can dismiss */}
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {/* Modal Header */}
        <div className="px-6 pt-6 pb-4 border-b border-[#1E293B] bg-[#0E1626]">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 font-bold text-lg text-white">
              W
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">WorkTrack Portal</h2>
              <p className="text-xs text-slate-400">Employee Attendance & Self-Service Management</p>
            </div>
          </div>

          {/* Role Tabs */}
          <div className="flex bg-[#0B101D] p-1 rounded-xl border border-[#1E293B] mt-4">
            <button
              onClick={() => { setTab('employee'); setError(''); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all ${
                tab === 'employee'
                  ? 'bg-blue-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <User className="w-4 h-4" />
              Employee Login
            </button>
            <button
              onClick={() => { setTab('admin'); setError(''); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all ${
                tab === 'admin'
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Shield className="w-4 h-4" />
              Admin Portal
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {tab === 'employee' ? (
            <div className="space-y-4">
              <form onSubmit={handleEmployeeSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Employee ID / Work Email / Phone
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="e.g. WT-001 or employee@zyrolix.co"
                      className="w-full pl-9 pr-3 py-2.5 bg-[#0B101D] border border-[#24334B] rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    PIN / Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter 4-digit PIN (default: 1234)"
                      className="w-full pl-9 pr-3 py-2.5 bg-[#0B101D] border border-[#24334B] rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 block">Default demo PIN: 1234</span>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-blue-600/30 disabled:opacity-50"
                >
                  {loading ? 'Authenticating...' : 'Sign In as Employee'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Notice - No Punching on Login Page */}
              <div className="pt-3 border-t border-[#1E293B]">
                <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] text-blue-300">
                  <span className="font-semibold text-white">Sign In Only: </span>
                  <span>Attendance punching cannot be done on the login screen. Please sign in to record attendance inside your portal.</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-500/30 text-slate-200">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-full bg-purple-600 text-white font-bold flex items-center justify-center shadow-md">
                    AM
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Alex Morgan</h3>
                    <p className="text-xs text-purple-300">System & HR Administrator</p>
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  Administrator role gives complete access to the 10 management modules: Live Dashboard, 128 Employee records, Shift scheduling, Overtime approvals, SMS dispatch, and Monthly Payroll.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAdminSubmit}
                className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-lg shadow-purple-600/30"
              >
                Continue to Admin Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
