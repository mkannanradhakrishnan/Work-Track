import React, { useState, useEffect } from 'react';
import {
  Download,
  Calendar,
  ArrowUpRight,
  ChevronDown,
  Clock,
  ArrowRight,
  AlertCircle,
  FileText,
  UserCheck,
  CheckCircle2
} from 'lucide-react';
import { api } from '../services/api';
import StatCard from '../components/StatCard';
import { useAuth } from '../context/AuthContext';

export default function Dashboard({ setActiveTab, onShowToast }) {
  const { currentUser, activeCompany } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState('13 Nov 2026');

  useEffect(() => {
    fetchDashboard();
  }, [activeCompany]);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.getDashboardOverview('2026-11-13');
      if (res.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error(err);
      if (onShowToast) onShowToast('Failed to load dashboard overview', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    if (onShowToast) onShowToast('Exporting dashboard overview report as PDF...', 'info');
    setTimeout(() => {
      window.print();
    }, 400);
  };

  if (loading && !data) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3 text-slate-400">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-xs font-medium">Loading workforce overview...</p>
        </div>
      </div>
    );
  }

  const metrics = data?.metrics || {};
  const attendanceOverview = data?.attendanceOverview || [];
  const payrollTrend = data?.payrollTrend || [];
  const activities = data?.recentActivities || [];
  const needsAttention = data?.needsAttention || { totalOpen: 12, items: [] };

  return (
    <div className="p-8 space-y-7 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <span>Dashboard</span>
            {activeCompany?.name && (
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                {activeCompany.name}
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Welcome back, {currentUser?.name || 'Administrator'}. Here's your {activeCompany?.name || 'workforce'} overview at a glance.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#223147] bg-white dark:bg-[#131C2E] hover:bg-slate-50 dark:hover:bg-[#162238] text-slate-700 dark:text-slate-200 shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>Export overview</span>
          </button>

          <div className="relative">
            <button className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#223147] bg-white dark:bg-[#131C2E] text-slate-700 dark:text-slate-200 shadow-sm">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>{selectedDate}</span>
              <ChevronDown className="w-3 h-3 text-slate-400 ml-1" />
            </button>
          </div>
        </div>
      </div>

      {/* 8 Primary Workforce Metric Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 xl:grid-cols-8 gap-3.5">
        <StatCard
          title="Total employees"
          value={metrics.totalEmployees?.value ?? 0}
          subtext={metrics.totalEmployees?.note ?? 'Add your first employee'}
          trendType="neutral"
          dotColor="bg-blue-400"
        />
        <StatCard
          title="Present today"
          value={metrics.presentToday?.value ?? 0}
          subtext={metrics.presentToday?.note ?? '0.0% attendance'}
          trendType="positive"
          dotColor="bg-emerald-400"
        />
        <StatCard
          title="Absent today"
          value={metrics.absentToday?.value ?? 0}
          subtext={metrics.absentToday?.note ?? '0.0% of workforce'}
          trendType="negative"
          dotColor="bg-rose-400"
        />
        <StatCard
          title="Late arrivals"
          value={metrics.lateArrivals?.value ?? 0}
          subtext={metrics.lateArrivals?.note ?? 'After grace period'}
          trendType="amber"
          dotColor="bg-amber-400"
        />
        <StatCard
          title="On leave"
          value={metrics.onLeave?.value ?? 0}
          subtext={metrics.onLeave?.note ?? '0 requests pending'}
          trendType="purple"
          dotColor="bg-purple-400"
        />
        <StatCard
          title="Active shifts"
          value={metrics.activeShifts?.value ?? 0}
          subtext={metrics.activeShifts?.note ?? 'Configured templates'}
          trendType="neutral"
          dotColor="bg-sky-400"
        />
        <StatCard
          title="Overtime hours"
          value={metrics.overtimeHours?.value ?? '0 h'}
          subtext={metrics.overtimeHours?.note ?? 'No overtime logged'}
          trendType="neutral"
          dotColor="bg-cyan-400"
        />
        <StatCard
          title="Monthly payroll"
          value={metrics.monthlyPayroll?.value ?? '$0'}
          subtext={metrics.monthlyPayroll?.note ?? 'No payroll generated yet'}
          trendType="neutral"
          dotColor="bg-indigo-400"
        />
      </div>

      {/* Charts Section: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Attendance Overview Stacked Chart */}
        <div className="lg:col-span-7 bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Attendance overview
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Daily team attendance this week
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button className="flex items-center gap-1.5 px-2.5 py-1 text-xs border border-slate-200 dark:border-[#223147] rounded-lg text-slate-600 dark:text-slate-300">
                <span>This week</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>
            </div>
          </div>

          {/* Chart Legend */}
          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 mt-4 mb-6">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600"></span>
              Present
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span>
              On leave
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-700"></span>
              Absent
            </span>
          </div>

          {/* Stacked Bar Graph Graphic */}
          <div className="h-56 flex items-end justify-between gap-4 sm:gap-6 pt-4 border-b border-slate-100 dark:border-[#1E2B3E] px-2 sm:px-6">
            {attendanceOverview.map((item, idx) => {
              const denom = item.total || 1;
              const presentH = (item.present / denom) * 160;
              const leaveH = (item.onLeave / denom) * 160;
              const absentH = (item.absent / denom) * 160;

              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                  <div className="relative w-full max-w-[48px] flex flex-col items-center justify-end h-44">
                    {/* Tooltip on hover */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-12 z-10 bg-slate-900 text-white text-[10px] py-1 px-2 rounded shadow-lg whitespace-nowrap pointer-events-none">
                      {item.present} Present • {item.onLeave} Leave • {item.absent} Absent
                    </div>

                    {/* Stacked bar segments */}
                    <div
                      style={{ height: `${absentH}px` }}
                      className="w-full bg-slate-300 dark:bg-slate-700 rounded-t-sm"
                    ></div>
                    <div
                      style={{ height: `${leaveH}px` }}
                      className="w-full bg-indigo-500"
                    ></div>
                    <div
                      style={{ height: `${presentH}px` }}
                      className="w-full bg-blue-600 rounded-b-sm"
                    ></div>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 group-hover:text-blue-500 transition-colors">
                    {item.day}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between items-center text-[11px] text-slate-400 mt-3 px-2">
            <span>0</span>
            <span>{Math.round((metrics.totalEmployees?.value ?? 0) * 0.25)}</span>
            <span>{Math.round((metrics.totalEmployees?.value ?? 0) * 0.5)}</span>
            <span>{Math.round((metrics.totalEmployees?.value ?? 0) * 0.75)}</span>
            <span>{metrics.totalEmployees?.value ?? 0} employees</span>
          </div>
        </div>

        {/* Right: Payroll Expenses 6-Month Trend */}
        <div className="lg:col-span-5 bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Payroll expenses
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Six-month spending trend
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20">
                <ArrowUpRight className="w-3 h-3" />
                2.9%
              </span>
            </div>

            <div className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-4">
              {metrics.monthlyPayroll?.value ?? '$0'}
            </div>
          </div>

          {/* Bar Chart Visualization */}
          <div className="h-44 flex items-end justify-between gap-3 pt-6 border-b border-slate-100 dark:border-[#1E2B3E] px-2">
            {payrollTrend.map((p, idx) => {
              const maxVal = 300000;
              const barH = (p.amount / maxVal) * 120;
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 group">
                  <div className="relative w-full max-w-[32px] flex items-end justify-center h-32">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 bg-slate-900 text-white text-[10px] py-0.5 px-1.5 rounded pointer-events-none whitespace-nowrap">
                      ${(p.amount / 1000).toFixed(1)}k
                    </div>
                    <div
                      style={{ height: `${barH}px` }}
                      className={`w-full rounded-t-md transition-all ${
                        p.current
                          ? 'bg-blue-600 shadow-md shadow-blue-500/30'
                          : 'bg-blue-100 dark:bg-slate-700/60 group-hover:bg-blue-200 dark:group-hover:bg-slate-600'
                      }`}
                    ></div>
                  </div>
                  <span className={`text-[11px] ${p.current ? 'font-bold text-blue-500' : 'text-slate-400'}`}>
                    {p.month}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 mt-3 pt-1">
            <span>200k baseline</span>
            <span>250k target</span>
            <span>300k ceiling</span>
          </div>
        </div>
      </div>

      {/* Today's Employee Attendance Section */}
      <div className="bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-[#1E2B3E] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Today's employee attendance
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Live roster and check-in statuses for {selectedDate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('attendance')}
              className="text-xs font-semibold text-blue-500 hover:text-blue-600 flex items-center gap-1 transition-colors"
            >
              Open attendance log <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-[#1E2B3E] text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-[#0F1626]">
                <th className="py-3 px-6">EMPLOYEE</th>
                <th className="py-3 px-4">ASSIGNED SHIFT</th>
                <th className="py-3 px-4">CHECK-IN</th>
                <th className="py-3 px-4">LATE MINUTES</th>
                <th className="py-3 px-4">STATUS</th>
                <th className="py-3 px-6 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E2B3E]">
              {(data?.todayHighlights || []).length === 0 ? (
                <tr>
                  <td colSpan="6" className="py-8 px-6 text-center text-slate-400">
                    No attendance records yet for {selectedDate}.
                  </td>
                </tr>
              ) : (data?.todayHighlights || []).map((emp) => (
                <tr
                  key={emp.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-[#162238] transition-colors"
                >
                  <td className="py-3.5 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-semibold text-xs flex items-center justify-center shrink-0 shadow-sm">
                        {emp.avatar || emp.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white block">
                          {emp.name}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {emp.id} • {emp.role}
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                    {emp.shift}
                  </td>

                  <td className="py-3.5 px-4 font-mono text-slate-800 dark:text-slate-200">
                    {emp.checkIn}
                  </td>

                  <td className="py-3.5 px-4">
                    {emp.late ? (
                      <span className="text-amber-500 font-medium">
                        {emp.late}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>

                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        emp.status === 'Present'
                          ? 'bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20'
                          : emp.status === 'Late Entry'
                          ? 'bg-amber-500/10 text-amber-500 dark:text-amber-400 border border-amber-500/20'
                          : emp.status === 'Half-day'
                          ? 'bg-blue-500/10 text-blue-500 dark:text-blue-400 border border-blue-500/20'
                          : emp.status === 'Leave'
                          ? 'bg-purple-500/10 text-purple-500 dark:text-purple-400 border border-purple-500/20'
                          : 'bg-rose-500/10 text-rose-500 dark:text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {emp.status}
                    </span>
                  </td>

                  <td className="py-3.5 px-6 text-right">
                    <button
                      onClick={() => setActiveTab('attendance')}
                      className="text-blue-500 hover:text-blue-600 font-medium flex items-center justify-end gap-1 ml-auto"
                    >
                      Details <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Row: Recent Activities & Needs Attention */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Activities */}
        <div className="lg:col-span-7 bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-[#1E2B3E]">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent activities</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">The latest from your workspace</p>
            </div>
            <button
              onClick={() => setActiveTab('attendance')}
              className="text-xs font-semibold text-blue-500 hover:text-blue-600 flex items-center gap-1 transition-colors"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-[#1E2B3E] mt-2">
            {activities.length > 0 ? (
              activities.slice(0, 4).map((act) => (
                <div key={act.id} className="py-3.5 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-500 flex items-center justify-center shrink-0 mt-0.5">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {act.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {act.description}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 whitespace-nowrap">
                    {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 py-4">No recent activities.</p>
            )}
          </div>
        </div>

        {/* Needs Your Attention */}
        <div className="lg:col-span-5 bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-[#1E2B3E]">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Needs your attention</h3>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20">
              {needsAttention.totalOpen} open
            </span>
          </div>

          <div className="space-y-3 mt-4">
            {needsAttention.items.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">All clear — no pending items.</p>
            ) : needsAttention.items.map((item) => (
              <div
                key={item.id}
                onClick={() => setActiveTab(item.link || 'leaves')}
                className="p-3 rounded-lg border border-slate-200/60 dark:border-[#1E2B3E] bg-slate-50/50 dark:bg-[#0F1626] hover:bg-slate-100 dark:hover:bg-[#172238] transition-all cursor-pointer flex items-center justify-between"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{item.title}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</p>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
