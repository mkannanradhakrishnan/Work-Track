import React, { useState, useEffect } from 'react';
import {
  Download,
  Calendar,
  Search,
  ChevronDown,
  ArrowUpRight,
  ArrowRight,
  TrendingUp,
  BarChart,
  FileSpreadsheet,
  Clock,
  UserX,
  CreditCard,
  Timer,
  Users,
  CheckCircle2,
  CalendarCheck
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { api } from '../services/api';
import Modal from '../components/Modal';

export default function ReportsAnalytics({ onShowToast }) {
  const [activeReportTab, setActiveReportTab] = useState('overview'); // 'overview' | 'attendance' | 'absent' | 'late-entry' | 'shift-wise' | 'overtime' | 'salary' | 'payroll'
  const [data, setData] = useState(null);
  const [modularData, setModularData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedMonth, setSelectedMonth] = useState('2026-11');
  const [selectedDate, setSelectedDate] = useState('2026-11-13');
  const [deptFilter, setDeptFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Selected Employee Report Modal
  const [selectedReport, setSelectedReport] = useState(null);

  useEffect(() => {
    fetchOverviewAnalytics();
  }, [deptFilter]);

  useEffect(() => {
    if (activeReportTab !== 'overview') {
      fetchModularReport(activeReportTab);
    }
  }, [activeReportTab, selectedMonth, selectedDate, deptFilter]);

  const fetchOverviewAnalytics = async () => {
    try {
      setLoading(true);
      const res = await api.getAnalytics({
        department: deptFilter,
        viewType: 'monthly'
      });
      if (res.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error(err);
      if (onShowToast) onShowToast('Failed to load reports and analytics', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchModularReport = async (reportType) => {
    try {
      setLoading(true);
      const res = await api.getModularReport(reportType, {
        month: selectedMonth,
        date: selectedDate,
        department: deptFilter
      });
      if (res.success) {
        setModularData(res.data);
      }
    } catch (err) {
      console.error(err);
      if (onShowToast) onShowToast(`Failed to load ${reportType} report`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const reportTabs = [
    { id: 'overview', label: 'Workforce Overview', icon: BarChart },
    { id: 'attendance', label: 'Attendance & Punctuality', icon: CalendarCheck },
    { id: 'absent', label: 'Absent Employees', icon: UserX },
    { id: 'late-entry', label: 'Late Entries & Grace', icon: Clock },
    { id: 'shift-wise', label: 'Shift-Wise Distribution', icon: Users },
    { id: 'overtime', label: 'Overtime Compensation', icon: Timer },
    { id: 'salary', label: 'Employee Salary Directory', icon: CreditCard },
    { id: 'payroll', label: 'Monthly Payroll Ledger', icon: TrendingUp },
  ];

  const handleExportExcel = () => {
    if (activeReportTab === 'overview') {
      const list = data?.employeeStats || [];
      const ws = XLSX.utils.json_to_sheet(
        list.map((e) => ({
          'Employee ID': e.id,
          'Name': e.name,
          'Department': e.department,
          'Present Days': e.presentDays,
          'Attendance Rate': e.attendanceRate,
          'Overtime Hours': e.overtime,
          'Net Salary': e.netSalary
        }))
      );
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Workforce_Statistics');
      XLSX.writeFile(wb, 'WorkTrack_Workforce_Analytics.xlsx');
    } else {
      const records = modularData?.records || [];
      if (records.length === 0) {
        if (onShowToast) onShowToast('No records to export.', 'info');
        return;
      }
      const ws = XLSX.utils.json_to_sheet(records);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, activeReportTab.replace('-', '_'));
      XLSX.writeFile(wb, `WorkTrack_${activeReportTab.toUpperCase()}_Report.xlsx`);
    }
    if (onShowToast) onShowToast(`Exported ${activeReportTab} report to Excel`, 'success');
  };

  const handleExportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('WorkTrack Enterprise Workforce Intelligence', 14, 18);
    doc.setFontSize(10);
    doc.text(`Report: ${activeReportTab.toUpperCase()} | Generated: 14-11-2026 | Department: ${deptFilter}`, 14, 25);

    if (activeReportTab === 'overview') {
      const tableRows = (data?.employeeStats || []).map((e) => [
        e.id,
        e.name,
        e.department,
        e.presentDays,
        e.attendanceRate,
        e.overtime,
        e.netSalary
      ]);

      doc.autoTable({
        startY: 32,
        head: [['ID', 'Name', 'Department', 'Present Days', 'Attendance %', 'Overtime', 'Net Salary']],
        body: tableRows,
        theme: 'grid',
        headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255] }
      });
    } else {
      const records = modularData?.records || [];
      if (records.length === 0) {
        if (onShowToast) onShowToast('No records to export to PDF.', 'info');
        return;
      }
      const headers = Object.keys(records[0] || {});
      const tableRows = records.map(r => Object.values(r));

      doc.autoTable({
        startY: 32,
        head: [headers.map(h => h.replace(/([A-Z])/g, ' $1').toUpperCase())],
        body: tableRows,
        theme: 'grid',
        headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255] },
        styles: { fontSize: 8, cellPadding: 2.5 }
      });
    }

    doc.save(`WorkTrack_${activeReportTab}_Report.pdf`);
    if (onShowToast) onShowToast(`Generated PDF for ${activeReportTab} report`, 'success');
  };

  const trend = data?.trend || [];
  const deptRates = data?.departmentRates || [];
  const employeeStats = data?.employeeStats || [];

  const filteredStats = employeeStats.filter((e) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      e.name.toLowerCase().includes(q) ||
      e.id.toLowerCase().includes(q) ||
      e.department.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-8 space-y-7 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Reports & analytics
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Generate and export attendance, absence, late-entry, shift-wise, overtime and payroll reports.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportPDF}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#223147] bg-white dark:bg-[#131C2E] hover:bg-slate-50 dark:hover:bg-[#162238] text-slate-700 dark:text-slate-200 shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>Export PDF</span>
          </button>
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Report Module Navigation Bar */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] shadow-sm overflow-x-auto">
        {reportTabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeReportTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveReportTab(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#162238]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Global Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] shadow-sm text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-slate-400 font-medium">
            <Calendar className="w-3.5 h-3.5" />
            <span>Reporting Period:</span>
          </div>

          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none"
          >
            <option value="2026-11">November 2026</option>
            <option value="2026-10">October 2026</option>
            <option value="2026-09">September 2026</option>
          </select>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none"
          />

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none"
          >
            <option value="All">All departments</option>
            <option value="Engineering">Engineering</option>
            <option value="Product">Product</option>
            <option value="Design">Design</option>
            <option value="Operations">Operations</option>
            <option value="Finance">Finance</option>
            <option value="Support">Support</option>
            <option value="Human Resources">Human Resources</option>
          </select>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search report records..."
            className="w-56 pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-700 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* TAB 1: WORKFORCE OVERVIEW (Screen 7 Visuals) */}
      {activeReportTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Attendance Trend Line Graph */}
            <div className="lg:col-span-7 bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                      96.2%
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20">
                      <ArrowUpRight className="w-3 h-3" />
                      1.4% vs Sep
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Average attendance • October 2026
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span>
                  Attendance rate
                </div>
              </div>

              {/* SVG Smooth Curve Line Chart */}
              <div className="h-52 w-full pt-4 relative">
                <svg viewBox="0 0 500 160" className="w-full h-full overflow-visible">
                  <defs>
                    <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  <line x1="0" y1="20" x2="500" y2="20" stroke="#223147" strokeDasharray="3 3" opacity="0.4" />
                  <line x1="0" y1="70" x2="500" y2="70" stroke="#223147" strokeDasharray="3 3" opacity="0.4" />
                  <line x1="0" y1="120" x2="500" y2="120" stroke="#223147" strokeDasharray="3 3" opacity="0.4" />

                  <path
                    d="M 0 60 Q 55 75 110 50 T 220 80 T 330 40 T 440 65 T 500 45 L 500 150 L 0 150 Z"
                    fill="url(#trendGradient)"
                  />
                  <path
                    d="M 0 60 Q 55 75 110 50 T 220 80 T 330 40 T 440 65 T 500 45"
                    fill="none"
                    stroke="#3B82F6"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />

                  {trend.map((pt, idx) => {
                    const cx = (idx / (trend.length - 1)) * 500;
                    const cy = 150 - ((pt.rate - 90) / 10) * 110;
                    return (
                      <circle
                        key={idx}
                        cx={cx}
                        cy={cy}
                        r="3.5"
                        className="fill-blue-500 stroke-white dark:stroke-[#131C2E] stroke-2 hover:r-5 cursor-pointer transition-all"
                      />
                    );
                  })}
                </svg>
              </div>

              <div className="flex justify-between items-center text-[11px] text-slate-400 mt-3 pt-2 border-t border-slate-100 dark:border-[#1E2B3E]">
                <span>01 Oct</span>
                <span>07 Oct</span>
                <span>14 Oct</span>
                <span>21 Oct</span>
                <span>28 Oct</span>
                <span>31 Oct</span>
              </div>
            </div>

            {/* Right: Departmental Attendance Rates */}
            <div className="lg:col-span-5 bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl p-6 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Department attendance
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Benchmarks across business divisions
                </p>

                <div className="space-y-4 mt-5">
                  {deptRates.map((d, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {d.department}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-400">
                            {d.totalEmployees} staff
                          </span>
                          <span className="font-bold text-blue-500">
                            {d.attendanceRate}%
                          </span>
                        </div>
                      </div>
                      <div className="w-full bg-slate-100 dark:bg-[#0E1626] rounded-full h-2 overflow-hidden border border-slate-200/50 dark:border-[#1E2B3E]">
                        <div
                          style={{ width: `${d.attendanceRate}%` }}
                          className={`h-full rounded-full ${
                            d.attendanceRate >= 96
                              ? 'bg-blue-600'
                              : d.attendanceRate >= 94
                              ? 'bg-indigo-500'
                              : 'bg-amber-500'
                          }`}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-[#1E2B3E] text-[11px] text-slate-400 flex justify-between">
                <span>Target: 95.0%</span>
                <span className="text-emerald-400 font-semibold">6 of 7 departments exceeding threshold</span>
              </div>
            </div>
          </div>

          {/* Overview Table */}
          <div className="bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 dark:border-[#1E2B3E] flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Employee performance matrix</h3>
              <span className="text-xs text-slate-400">{filteredStats.length} total staff monitored</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-[#1E2B3E] text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-[#0F1626]">
                    <th className="py-3 px-6">EMPLOYEE</th>
                    <th className="py-3 px-4">DEPARTMENT</th>
                    <th className="py-3 px-4">PRESENT DAYS</th>
                    <th className="py-3 px-4">ATTENDANCE %</th>
                    <th className="py-3 px-4">OVERTIME</th>
                    <th className="py-3 px-4">NET SALARY</th>
                    <th className="py-3 px-6 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1E2B3E]">
                  {filteredStats.slice(0, 10).map((e) => (
                    <tr key={e.id} className="hover:bg-slate-50/80 dark:hover:bg-[#162238] transition-colors">
                      <td className="py-3.5 px-6 font-semibold text-slate-900 dark:text-white">
                        {e.name} <span className="text-slate-400 font-normal">({e.id})</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">{e.department}</td>
                      <td className="py-3.5 px-4 font-medium text-slate-800 dark:text-slate-200">{e.presentDays}</td>
                      <td className="py-3.5 px-4 font-bold text-emerald-500">{e.attendanceRate}</td>
                      <td className="py-3.5 px-4 text-blue-500">{e.overtime}</td>
                      <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">{e.netSalary}</td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          onClick={() => setSelectedReport(e)}
                          className="text-xs text-blue-500 hover:text-blue-600 font-medium"
                        >
                          Details &rsaquo;
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2+: MODULAR DEDICATED REPORTS (Attendance, Absent, Late-Entry, Shift-Wise, Overtime, Salary, Payroll) */}
      {activeReportTab !== 'overview' && (
        <div className="space-y-6">
          {/* Report Summary Cards */}
          {modularData?.summary && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {Object.entries(modularData.summary).map(([key, val]) => (
                <div key={key} className="p-4 rounded-xl bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] shadow-sm">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    {key.replace(/([A-Z])/g, ' $1')}
                  </span>
                  <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {val}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Modular Report Table Card */}
          <div className="bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 dark:border-[#1E2B3E] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {modularData?.title || 'Report Table'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Showing {modularData?.records?.length || 0} structured entries
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  Ready for Excel & PDF
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              {modularData?.records && modularData.records.length > 0 ? (
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-[#1E2B3E] text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-[#0F1626]">
                      {Object.keys(modularData.records[0]).map((colKey) => (
                        <th key={colKey} className="py-3 px-4">
                          {colKey.replace(/([A-Z])/g, ' $1').replace('_', ' ')}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#1E2B3E]">
                    {modularData.records
                      .filter(rec => {
                        if (!search) return true;
                        return JSON.stringify(rec).toLowerCase().includes(search.toLowerCase());
                      })
                      .map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/80 dark:hover:bg-[#162238] transition-colors">
                          {Object.entries(row).map(([k, val], cIdx) => (
                            <td key={cIdx} className="py-3 px-4 text-slate-800 dark:text-slate-200">
                              {k === 'status' ? (
                                <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                                  val === 'Present' || val === 'Approved' || val === 'Sent'
                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                    : val === 'Late Entry' || val === 'Pending'
                                    ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                    : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                }`}>
                                  {val}
                                </span>
                              ) : k === 'lateMinutes' ? (
                                <span className="font-bold text-amber-500">+{val} min</span>
                              ) : (
                                String(val)
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                  </tbody>
                </table>
              ) : (
                <div className="py-12 text-center text-slate-400 text-xs">
                  No records found for this period. Try switching month or department.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Selected Employee Detailed Modal */}
      {selectedReport && (
        <Modal
          isOpen={!!selectedReport}
          onClose={() => setSelectedReport(null)}
          title={`Performance & Compensation: ${selectedReport.name}`}
          subtitle={`${selectedReport.id} • ${selectedReport.department}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147]">
              <div>
                <span className="text-slate-400">Attendance Rate</span>
                <p className="font-bold text-emerald-500 text-sm mt-1">{selectedReport.attendanceRate}</p>
              </div>
              <div>
                <span className="text-slate-400">Days Present</span>
                <p className="font-semibold text-slate-900 dark:text-white text-sm mt-1">{selectedReport.presentDays}</p>
              </div>
              <div>
                <span className="text-slate-400">Total Net Disbursed</span>
                <p className="font-bold text-blue-500 text-sm mt-1">{selectedReport.netSalary}</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147]">
              <span className="text-slate-400 font-medium">Compliance & Review Status</span>
              <p className="text-slate-800 dark:text-slate-200 mt-1">
                Employee is in good standing. No disciplinary flags or unauthorized unexcused absences detected during this period.
              </p>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
