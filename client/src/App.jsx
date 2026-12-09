import React, { useState, useEffect } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import TopNavbar from './components/TopNavbar';
import ChatBox from './components/ChatBox';
import Toast from './components/Toast';
import Modal from './components/Modal';
import LoginModal from './components/LoginModal';

import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import Employees from './pages/Employees';
import Attendance from './pages/Attendance';
import Shifts from './pages/Shifts';
import Overtime from './pages/Overtime';
import Payroll from './pages/Payroll';
import LeaveManagement from './pages/LeaveManagement';
import SMSNotifications from './pages/SMSNotifications';
import ReportsAnalytics from './pages/ReportsAnalytics';
import Settings from './pages/Settings';
import EmployeePortal from './pages/EmployeePortal';

import {
  Search,
  ArrowRight,
  LayoutDashboard,
  Users,
  CalendarCheck,
  Clock,
  Timer,
  CreditCard,
  Palmtree,
  Smartphone,
  BarChart3,
  Settings as SettingsIcon,
  UserCheck
} from 'lucide-react';

export function WorkTrackApp() {
  const { currentUser, currentPath, isEmployee, isLoginModalOpen, setIsLoginModalOpen } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [leaveBadgeCount, setLeaveBadgeCount] = useState(0);
  const [toast, setToast] = useState({ message: '', type: 'success' });
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(false);

  // When switching to employee mode, open portal tab
  useEffect(() => {
    if (isEmployee) {
      setActiveTab('portal');
    } else if (currentUser && !isEmployee && activeTab === 'portal') {
      setActiveTab('dashboard');
    }
  }, [isEmployee, currentUser]);

  // Global ⌘K shortcut for search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchModalOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  // Dedicated separate login page route / gatekeeper
  if (currentPath === '/login' || !currentUser) {
    return (
      <div className="min-h-screen bg-[#070B14] text-slate-100 font-sans">
        <LoginPage onShowToast={showToast} />
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast({ message: '', type: 'success' })}
        />
      </div>
    );
  }

  const navItems = [
    { id: 'portal', name: 'Employee Portal', desc: 'Punch in/out, view shift, payslips & request leave', icon: UserCheck },
    { id: 'dashboard', name: 'Dashboard', desc: 'Workforce overview, attendance & payroll charts', icon: LayoutDashboard },
    { id: 'employees', name: 'Employee Directory', desc: 'Add, view, edit or delete employees & compensation', icon: Users },
    { id: 'attendance', name: 'Attendance & Punches', desc: 'Check-in, check-out, working hours, late arrivals', icon: CalendarCheck },
    { id: 'shifts', name: 'Shift Management', desc: 'Shift timings, overnight rotations, break & grace rules', icon: Clock },
    { id: 'overtime', name: 'Overtime Approvals', desc: 'Review extra hours, OT rates and approve payments', icon: Timer },
    { id: 'payroll', name: 'Payroll & Payslips', desc: 'Generate monthly payroll & download PDF payslips', icon: CreditCard },
    { id: 'leaves', name: 'Leave Management', desc: 'Review leave requests & submit time away', icon: Palmtree },
    { id: 'sms', name: 'SMS Notification Center', desc: 'Absence alerts, duplicate prevention & SMS logs', icon: Smartphone },
    { id: 'reports', name: 'Reports & Analytics', desc: 'Department benchmarks, trends & Excel exports', icon: BarChart3 },
    { id: 'settings', name: 'Company Settings', desc: 'Working days, grace periods, payroll divisors & theme', icon: SettingsIcon },
  ];

  const filteredNav = navItems.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.desc.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-[#0B101D] text-slate-800 dark:text-slate-100 font-sans transition-colors duration-200">
      {/* Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        leaveBadgeCount={leaveBadgeCount}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        <TopNavbar
          activeTab={activeTab}
          onSearchClick={() => setSearchModalOpen(true)}
          isChatOpen={isChatOpen}
          onToggleChat={() => setIsChatOpen(prev => !prev)}
        />

        {/* Common & Private Employee Chat Box (Docked below Top Navigation Bar on the right) */}
        <ChatBox
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          onShowToast={showToast}
        />

        <main className="flex-1 overflow-y-auto">
          {activeTab === 'portal' && (
            <EmployeePortal
              onShowToast={showToast}
              onToggleChat={() => setIsChatOpen(prev => !prev)}
            />
          )}
          {activeTab === 'dashboard' && (
            <Dashboard setActiveTab={setActiveTab} onShowToast={showToast} />
          )}
          {activeTab === 'employees' && (
            <Employees onShowToast={showToast} />
          )}
          {activeTab === 'attendance' && (
            <Attendance onShowToast={showToast} />
          )}
          {activeTab === 'shifts' && (
            <Shifts onShowToast={showToast} />
          )}
          {activeTab === 'overtime' && (
            <Overtime onShowToast={showToast} />
          )}
          {activeTab === 'payroll' && (
            <Payroll onShowToast={showToast} />
          )}
          {activeTab === 'leaves' && (
            <LeaveManagement onShowToast={showToast} onBadgeUpdate={setLeaveBadgeCount} />
          )}
          {activeTab === 'sms' && (
            <SMSNotifications onShowToast={showToast} />
          )}
          {activeTab === 'reports' && (
            <ReportsAnalytics onShowToast={showToast} />
          )}
          {activeTab === 'settings' && (
            <Settings onShowToast={showToast} />
          )}
        </main>
      </div>

      {/* Toast Alerts */}
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: '', type: 'success' })}
      />

      {/* Employee & Admin Login Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onShowToast={showToast}
      />

      {/* Quick Search ⌘K Modal */}
      {searchModalOpen && (
        <Modal
          isOpen={searchModalOpen}
          onClose={() => { setSearchModalOpen(false); setSearchQuery(''); }}
          title="Quick Navigation & Search"
          subtitle="Navigate anywhere across WorkTrack or press Esc to close"
        >
          <div className="space-y-4 text-xs">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to module, report or employee..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1.5 max-h-72 overflow-y-auto">
              {filteredNav.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setSearchModalOpen(false);
                      setSearchQuery('');
                    }}
                    className="w-full p-2.5 rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-[#223147] hover:bg-slate-100 dark:hover:bg-[#162238] transition-all text-left flex items-center justify-between group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white block">
                          {item.name}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {item.desc}
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500 transition-colors" />
                  </button>
                );
              })}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <WorkTrackApp />
      </AuthProvider>
    </ThemeProvider>
  );
}
