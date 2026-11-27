import React, { useState } from 'react';
import { Search, Bell, Sun, Moon, ChevronDown, CheckCircle, Clock, AlertTriangle, User, Shield, LogOut, Building2, Plus, MessagesSquare } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export default function TopNavbar({ activeTab, onSearchClick, isChatOpen, onToggleChat }) {
  const { theme, toggleTheme } = useTheme();
  const { currentUser, isEmployee, loginAsAdmin, setIsLoginModalOpen, logout, companies, activeCompany, switchCompany } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showCompanyDropdown, setShowCompanyDropdown] = useState(false);

  // Capitalize activeTab for breadcrumb
  const pageTitles = {
    dashboard: 'Dashboard',
    employees: 'Employees',
    attendance: 'Attendance',
    shifts: 'Shifts',
    overtime: 'Overtime',
    payroll: 'Payroll',
    leaves: 'Leave management',
    sms: 'SMS alerts',
    reports: 'Reports & analytics',
    settings: 'Settings'
  };

  const currentTitle = isEmployee
    ? 'Employee Self-Service Portal'
    : (pageTitles[activeTab] || 'Workspace');

  // Initials
  const initials = isEmployee
    ? (currentUser?.name?.split(' ').map(n => n[0]).join('').substring(0, 2) || 'EM')
    : 'AM';

  return (
    <header className="h-16 px-8 flex items-center justify-between border-b bg-white dark:bg-[#0B101D] border-slate-200 dark:border-[#1E293B] sticky top-0 z-20">
      {/* Breadcrumbs & Active Company Portal */}
      <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
        {/* Company Portal Selector Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowCompanyDropdown(!showCompanyDropdown)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#131C2E] border border-slate-200 dark:border-[#24334B] hover:border-cyan-500/50 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
          >
            <Building2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="max-w-[130px] truncate">{activeCompany?.name || 'Acme Technologies'}</span>
            <span className="text-[10px] px-1 py-0.2 rounded bg-cyan-500/20 text-cyan-400 font-mono font-bold">
              {activeCompany?.code || 'ACME'}
            </span>
            <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
          </button>

          {showCompanyDropdown && (
            <div className="absolute left-0 mt-2 w-64 bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-[#24334B] rounded-xl shadow-xl z-50 p-2 text-xs animate-in fade-in zoom-in-95">
              <div className="text-[10px] font-bold text-slate-400 px-2 py-1 uppercase tracking-wider">
                Switch Organization:
              </div>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {(companies || []).map((comp) => (
                  <button
                    key={comp.id}
                    onClick={() => {
                      switchCompany(comp);
                      setShowCompanyDropdown(false);
                      window.location.reload();
                    }}
                    className={`w-full p-2 rounded-lg text-left flex items-center justify-between transition-colors ${
                      comp.id === activeCompany?.id
                        ? 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/30'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="truncate min-w-0 pr-1">
                      <p className="font-semibold truncate">{comp.name}</p>
                      <p className="text-[10px] text-slate-400 truncate">{comp.industry || 'Enterprise'}</p>
                    </div>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-cyan-400 font-bold">
                      {comp.code}
                    </span>
                  </button>
                ))}
              </div>
              <button
                onClick={() => {
                  setShowCompanyDropdown(false);
                  logout();
                }}
                className="w-full mt-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-left px-2 py-1 text-cyan-500 hover:text-cyan-400 font-semibold text-[11px] flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                + Create New Company Portal
              </button>
            </div>
          )}
        </div>

        <span className="hidden md:inline">&rsaquo;</span>
        <span className="font-semibold text-slate-900 dark:text-slate-100 hidden md:inline">{currentTitle}</span>
        {isEmployee && (
          <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/30">
            Employee View
          </span>
        )}
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-3">
        {/* Switcher Button */}
        {isEmployee ? (
          <button
            onClick={loginAsAdmin}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600/15 hover:bg-purple-600/25 border border-purple-500/30 text-purple-400 hover:text-purple-300 text-xs font-semibold transition-colors"
          >
            <Shield className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Admin Console</span>
            <span className="md:hidden">Admin</span>
          </button>
        ) : (
          <button
            onClick={() => setIsLoginModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 border border-blue-500/30 text-blue-400 hover:text-blue-300 text-xs font-semibold transition-colors"
          >
            <User className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Employee Portal</span>
            <span className="md:hidden">Employee</span>
          </button>
        )}

        {/* Dedicated Sign Out / Go to Login Page Button */}
        <button
          onClick={logout}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-[#131C2E] hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-slate-200 dark:border-[#24334B] hover:border-rose-400/50 text-slate-600 dark:text-slate-300 hover:text-rose-500 dark:hover:text-rose-400 text-xs font-medium transition-colors"
          title="Sign out and open the separate Login Page"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>

        {/* Search Bar (Admin Mode) */}
        {!isEmployee && (
          <div
            onClick={onSearchClick}
            className="relative hidden xl:flex items-center cursor-pointer group"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none group-hover:text-blue-500 transition-colors" />
            <input
              type="text"
              readOnly
              placeholder="Search anything... ⌘K"
              className="w-44 pl-9 pr-8 py-1.5 text-xs bg-slate-50 dark:bg-[#131C2E] border border-slate-200 dark:border-[#24334B] rounded-lg text-slate-700 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none cursor-pointer"
            />
            <kbd className="absolute right-2 top-2 text-[10px] font-mono bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700">
              ⌘K
            </kbd>
          </div>
        )}

        {/* Team Chat Trigger Button (Common Feed & Private DMs) */}
        <button
          onClick={onToggleChat}
          className={`relative px-2.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 text-xs font-semibold ${
            isChatOpen
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25 border border-blue-500/30'
              : 'text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-[#162238] border border-slate-200 dark:border-[#24334B]'
          }`}
          title="Team Chat: Assign Works & Clarify Doubts"
        >
          <MessagesSquare className={`w-3.5 h-3.5 ${isChatOpen ? 'text-white' : 'text-blue-500'}`} />
          <span className="hidden md:inline">Team Chat</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-[#0B101D]"></span>
        </button>

        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
          className="p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#162238] border border-transparent hover:border-slate-200 dark:hover:border-[#24334B] transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#162238] transition-colors"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-500 ring-2 ring-white dark:ring-[#0B101D]"></span>
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-[#24334B] rounded-xl shadow-xl z-50 p-3 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Notifications
                </span>
                <span className="text-[11px] text-blue-500 hover:underline cursor-pointer">Mark read</span>
              </div>

              <div className="space-y-2 mt-2 text-xs">
                <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/30 flex gap-2.5">
                  <CheckCircle className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">October Payroll Processed</p>
                    <p className="text-slate-500 dark:text-slate-400 text-[11px]">$284,580 disbursed to 128 employees</p>
                  </div>
                </div>
                <div className="p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors flex gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">6 Leave Requests Pending</p>
                    <p className="text-slate-500 dark:text-slate-400 text-[11px]">Sophie Chen, Ethan Brooks need review</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Pill */}
        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2.5 pl-2 pr-1 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-[#162238] transition-colors"
          >
            <div className={`w-8 h-8 rounded-full ${
              isEmployee
                ? 'bg-gradient-to-tr from-blue-600 to-indigo-500'
                : 'bg-gradient-to-tr from-purple-600 to-indigo-600'
            } text-white font-semibold text-xs flex items-center justify-center shadow-md`}>
              {initials}
            </div>
            <div className="text-left hidden sm:block">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight">
                {currentUser?.name || 'User'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                {isEmployee
                  ? (currentUser?.designation || `Employee ${currentUser?.id}`)
                  : (currentUser?.access_level || currentUser?.title || 'Super Admin')}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-[#24334B] rounded-xl shadow-xl z-50 p-2 text-xs text-slate-700 dark:text-slate-300">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
                <p className="font-semibold text-slate-900 dark:text-white">{currentUser?.name}</p>
                <p className="text-[11px] text-slate-500">{currentUser?.email}</p>
                <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 font-mono">
                  {isEmployee ? `ID: ${currentUser?.id}` : `Access: ${currentUser?.access_level || 'Super Admin'}`}
                </span>
              </div>

              {isEmployee ? (
                <>
                  <button
                    onClick={() => { setShowUserMenu(false); loginAsAdmin(); }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 text-purple-400 font-medium"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    Switch to Admin Console
                  </button>
                  <button
                    onClick={() => { setShowUserMenu(false); setIsLoginModalOpen(true); }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-2"
                  >
                    <User className="w-3.5 h-3.5" />
                    Switch Employee Account
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => { setShowUserMenu(false); setIsLoginModalOpen(true); }}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-2 text-blue-400 font-medium"
                  >
                    <User className="w-3.5 h-3.5" />
                    Employee Self-Service
                  </button>
                </>
              )}

              <div className="border-t border-slate-100 dark:border-slate-800 my-1"></div>
              <button
                onClick={() => { setShowUserMenu(false); logout(); }}
                className="w-full text-left px-3 py-2 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors flex items-center gap-2 font-medium"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out / Return to Login Page
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
