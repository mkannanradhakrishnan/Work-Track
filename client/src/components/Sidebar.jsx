import React from 'react';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  Clock,
  Timer,
  CreditCard,
  Palmtree,
  BarChart3,
  Settings,
  MessageSquare,
  Check,
  User,
  Shield,
  Sparkles,
  LogOut
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ activeTab, setActiveTab, leaveBadgeCount = 0 }) {
  const { currentUser, isEmployee, loginAsAdmin, setIsLoginModalOpen, logout, activeCompany } = useAuth();

  const adminMenuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'employees', label: 'Employees', icon: Users },
    { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
    { id: 'shifts', label: 'Shifts', icon: Clock },
    { id: 'overtime', label: 'Overtime', icon: Timer },
    { id: 'payroll', label: 'Payroll', icon: CreditCard },
    { id: 'leaves', label: 'Leave management', icon: Palmtree, badge: leaveBadgeCount },
    { id: 'sms', label: 'SMS alerts', icon: MessageSquare },
    { id: 'reports', label: 'Reports & analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  // Filter navigation items by employer permissions (Role Based Access Control)
  const allowedMenuItems = isEmployee
    ? adminMenuItems
    : (currentUser?.permissions
        ? adminMenuItems.filter(item => currentUser.permissions.includes(item.id))
        : adminMenuItems);

  return (
    <aside className="w-64 flex-shrink-0 min-h-screen bg-[#0E1524] dark:bg-[#0B101D] text-slate-300 border-r border-[#1B263B] dark:border-[#1E293B] flex flex-col justify-between select-none">
      <div>
        {/* Brand Header */}
        <div className="h-16 flex items-center px-6 gap-3 border-b border-[#1A253A] dark:border-[#172033]">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/25">
            <Check className="w-5 h-5 stroke-[2.75]" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight text-white block leading-none">WorkTrack</span>
            <span className="text-[10px] text-cyan-400 font-semibold flex items-center gap-1 mt-0.5 truncate max-w-[150px]">
              <span className="truncate">{activeCompany?.name || 'No Portal'}</span>
              {activeCompany?.code && (
                <span className="font-mono text-[9px] px-1 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-bold shrink-0">
                  {activeCompany.code}
                </span>
              )}
            </span>
          </div>
        </div>

        {/* Employee Login / Portal Fast-Switch Card */}
        <div className="p-3 mx-3 mt-4 rounded-xl bg-gradient-to-r from-blue-950/40 to-indigo-950/40 border border-blue-500/25">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400" />
              {isEmployee ? 'Active Portal' : 'Employee Access'}
            </span>
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-mono font-medium">
              {isEmployee ? currentUser?.id : 'Self-Service'}
            </span>
          </div>

          {isEmployee ? (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-white truncate">
                {currentUser?.name}
              </div>
              <p className="text-[10px] text-slate-400 truncate">
                {currentUser?.designation}
              </p>
              <div className="flex gap-1.5 pt-1">
                <button
                  onClick={() => setActiveTab('portal')}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors ${
                    activeTab === 'portal'
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-[#131C2E] text-slate-300 hover:text-white'
                  }`}
                >
                  <User className="w-3 h-3" />
                  My Portal
                </button>
                <button
                  onClick={loginAsAdmin}
                  className="py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-purple-600/30 hover:bg-purple-600 text-purple-300 hover:text-white transition-colors"
                  title="Switch to Admin Console"
                >
                  <Shield className="w-3 h-3" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold text-white truncate">
                  {currentUser?.name || 'Administrator'}
                </span>
                <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase tracking-wider shrink-0 border ${
                  currentUser?.access_level === 'HR Manager'
                    ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
                    : currentUser?.access_level === 'Payroll & Finance Head'
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : currentUser?.access_level === 'Shift Supervisor'
                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                    : 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                }`}>
                  {currentUser?.access_level || 'Super Admin'}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 truncate">
                {currentUser?.title || 'HR & Operations Director'}
              </p>
              <button
                onClick={() => setIsLoginModalOpen(true)}
                className="w-full py-1.5 px-2 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 hover:text-white text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors border border-blue-500/30 mt-1"
              >
                <User className="w-3.5 h-3.5" />
                Switch to Employee
              </button>
            </div>
          )}
        </div>

        {/* Section Title */}
        <div className="px-6 pt-5 pb-2">
          <span className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">
            {isEmployee ? 'NAVIGATION' : 'PEOPLE OPERATIONS'}
          </span>
        </div>

        {/* Navigation Items */}
        <nav className="px-3 space-y-1">
          {/* If employee is active, show My Portal at top */}
          {isEmployee && (
            <button
              onClick={() => setActiveTab('portal')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-[13.5px] font-medium transition-all ${
                activeTab === 'portal'
                  ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center gap-3">
                <User className={`w-4 h-4 ${activeTab === 'portal' ? 'text-blue-400' : 'text-slate-400'}`} />
                <span>My Employee Portal</span>
              </div>
              <span className="text-[10px] bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded font-mono">
                PORTAL
              </span>
            </button>
          )}

          {allowedMenuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-[13.5px] font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600/15 text-blue-400 dark:text-blue-400 border border-blue-500/30 dark:border-blue-500/20 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-blue-400' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    isActive
                      ? 'bg-blue-500 text-white'
                      : 'bg-indigo-950 text-indigo-300 dark:bg-indigo-900/50 dark:text-indigo-300 border border-indigo-700/40'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Info & Logout */}
      <div className="p-4 border-t border-[#1A253A] dark:border-[#172033] text-xs text-slate-400 space-y-2">
        <button
          onClick={logout}
          className="w-full py-2 px-3 rounded-xl bg-[#131C2E] hover:bg-rose-950/30 border border-[#24334B] hover:border-rose-500/30 text-slate-300 hover:text-rose-400 text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out / Login Page
        </button>

        <div className="flex items-center justify-between pt-1">
          <span className="text-slate-500 font-medium text-[11px]">WorkTrack Pro v2.4</span>
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            System Live
          </span>
        </div>
      </div>
    </aside>
  );
}
