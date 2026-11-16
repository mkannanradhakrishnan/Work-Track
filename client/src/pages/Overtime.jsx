import React, { useState, useEffect } from 'react';
import {
  Download,
  Calendar,
  Filter,
  CheckCircle,
  XCircle,
  Search,
  ArrowRight,
  Clock,
  DollarSign
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { api } from '../services/api';
import StatCard from '../components/StatCard';
import Modal from '../components/Modal';

export default function Overtime({ onShowToast }) {
  const [requests, setRequests] = useState([]);
  const [stats, setStats] = useState({
    totalHours: 186.5,
    approvedHours: 162.0,
    pendingHours: 24.5,
    pendingCount: 4,
    totalPayment: 4476.0,
    pendingPayment: 588.0,
    employeeCount: 42
  });
  const [loading, setLoading] = useState(true);

  // Tabs & Filters
  const [activeTab, setActiveTab] = useState('All requests'); // 'All requests' | 'Pending' | 'Approved' | 'Rejected'
  const [selectedMonth, setSelectedMonth] = useState('2026-11');
  const [deptFilter, setDeptFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Selected Detail Modal
  const [selectedDetail, setSelectedDetail] = useState(null);

  useEffect(() => {
    fetchOvertime();
  }, [selectedMonth, activeTab, deptFilter]);

  const fetchOvertime = async () => {
    try {
      setLoading(true);
      const res = await api.getOvertime({
        month: selectedMonth,
        status: activeTab === 'All requests' ? 'All' : activeTab,
        department: deptFilter
      });
      if (res.success) {
        setRequests(res.data);
        if (res.stats) setStats(res.stats);
      }
    } catch (err) {
      console.error(err);
      if (onShowToast) onShowToast('Failed to load overtime requests', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      const res = await api.updateOvertimeStatus(id, {
        status,
        approved_by: 'Alex Morgan'
      });
      if (res.success) {
        if (onShowToast) onShowToast(`Overtime request ${status.toLowerCase()}!`, 'success');
        fetchOvertime();
      }
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    }
  };

  const handleExport = () => {
    const ws = XLSX.utils.json_to_sheet(
      requests.map((r) => ({
        'Employee ID': r.employee_code,
        'Name': r.employee_name,
        'Department': r.department,
        'Date': r.date,
        'Regular Hours': `${r.regular_hours} hrs`,
        'Actual Hours': `${r.actual_hours} hrs`,
        'OT Hours': `${r.ot_hours} hrs`,
        'OT Rate': `$${r.ot_rate}/hr`,
        'Payment': `$${r.payment}`,
        'Status': r.status,
        'Approved By': r.approved_by || 'N/A',
        'Notes': r.notes || ''
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Overtime');
    XLSX.writeFile(wb, `WorkTrack_Overtime_${selectedMonth}.xlsx`);
    if (onShowToast) onShowToast('Overtime report exported to Excel', 'success');
  };

  const filteredRequests = requests.filter((r) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      r.employee_name?.toLowerCase().includes(q) ||
      r.employee_code?.toLowerCase().includes(q) ||
      r.department?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Overtime management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Review extra hours. Keep every payment accurate.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#223147] bg-white dark:bg-[#131C2E] hover:bg-slate-50 dark:hover:bg-[#162238] text-slate-700 dark:text-slate-200 shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>Export report</span>
          </button>

          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#223147] bg-white dark:bg-[#131C2E] text-slate-700 dark:text-slate-200 shadow-sm"
          >
            <option value="2026-11">November 2026</option>
            <option value="2026-10">October 2026</option>
            <option value="2026-09">September 2026</option>
          </select>
        </div>
      </div>

      {/* 4 Stat Cards Row - Exactly matches Screen 4 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total overtime"
          value={`${stats.totalHours || 186.5} h`}
          subtext={`Across ${stats.employeeCount || 42} employees`}
          trendType="neutral"
          dotColor="bg-blue-400"
        />
        <StatCard
          title="Approved hours"
          value={`${stats.approvedHours || 162.0} h`}
          subtext="Ready for November payroll"
          trendType="positive"
          dotColor="bg-emerald-400"
        />
        <StatCard
          title="Pending approval"
          value={`${stats.pendingHours || 24.5} h`}
          subtext={`${stats.pendingCount || 4} requests need your review`}
          trendType="amber"
          dotColor="bg-amber-400"
        />
        <StatCard
          title="Estimated OT payment"
          value={`$${Number(stats.totalPayment || 4476).toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          subtext={`Includes $${Number(stats.pendingPayment || 588).toFixed(2)} pending`}
          trendType="neutral"
          dotColor="bg-cyan-400"
        />
      </div>

      {/* Table Card */}
      <div className="bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl shadow-sm overflow-hidden">
        {/* Tabs and Filters Row */}
        <div className="p-5 border-b border-slate-100 dark:border-[#1E2B3E] flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Tabs */}
          <div className="flex items-center gap-1 border-b border-transparent">
            {['All requests', 'Pending', 'Approved', 'Rejected'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all ${
                  activeTab === tab
                    ? 'bg-blue-600/15 text-blue-500 dark:text-blue-400 border border-blue-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab === 'Pending' ? `Pending ${stats.pendingCount || 4}` : tab}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee..."
                className="w-48 pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-700 dark:text-slate-200 placeholder-slate-400 focus:outline-none"
              />
            </div>

            {/* Department */}
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="All">All departments</option>
              <option value="Engineering">Engineering</option>
              <option value="Product">Product</option>
              <option value="Design">Design</option>
              <option value="Operations">Operations</option>
              <option value="Finance">Finance</option>
              <option value="Support">Support</option>
            </select>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-[#1E2B3E] text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-[#0F1626]">
                <th className="py-3 px-6">EMPLOYEE</th>
                <th className="py-3 px-4">DATE</th>
                <th className="py-3 px-4">REGULAR</th>
                <th className="py-3 px-4">ACTUAL</th>
                <th className="py-3 px-4">OVERTIME</th>
                <th className="py-3 px-4">OT RATE</th>
                <th className="py-3 px-4">PAYMENT</th>
                <th className="py-3 px-4">STATUS</th>
                <th className="py-3 px-6 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E2B3E]">
              {filteredRequests.map((ot) => (
                <tr
                  key={ot.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-[#162238] transition-colors"
                >
                  {/* Employee */}
                  <td className="py-3.5 px-6">
                    <span className="font-semibold text-slate-900 dark:text-white block">
                      {ot.employee_name}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {ot.employee_code}
                    </span>
                  </td>

                  {/* Date */}
                  <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                    {ot.date}
                  </td>

                  {/* Regular */}
                  <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                    {ot.regular_hours}h
                  </td>

                  {/* Actual */}
                  <td className="py-3.5 px-4 text-slate-800 dark:text-slate-200 font-medium">
                    {ot.actual_hours}h
                  </td>

                  {/* Overtime */}
                  <td className="py-3.5 px-4 text-blue-500 font-bold">
                    {ot.ot_hours}h
                  </td>

                  {/* OT Rate */}
                  <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                    ${ot.ot_rate} / h
                  </td>

                  {/* Payment */}
                  <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                    ${Number(ot.payment).toFixed(2)}
                  </td>

                  {/* Status */}
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        ot.status === 'Approved'
                          ? 'bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20'
                          : ot.status === 'Pending'
                          ? 'bg-amber-500/10 text-amber-500 dark:text-amber-400 border border-amber-500/20'
                          : 'bg-rose-500/10 text-rose-500 dark:text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {ot.status}
                    </span>
                  </td>

                  {/* Action */}
                  <td className="py-3.5 px-6 text-right">
                    {ot.status === 'Pending' ? (
                      <div className="flex items-center justify-end gap-2 text-xs">
                        <button
                          onClick={() => handleUpdateStatus(ot.id, 'Approved')}
                          className="px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 font-medium border border-emerald-500/20"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(ot.id, 'Rejected')}
                          className="px-2.5 py-1 rounded bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 font-medium border border-rose-500/20"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setSelectedDetail(ot)}
                        className="text-xs text-blue-500 hover:text-blue-600 font-medium flex items-center justify-end gap-1"
                      >
                        View details <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Overtime Details Modal */}
      {selectedDetail && (
        <Modal
          isOpen={!!selectedDetail}
          onClose={() => setSelectedDetail(null)}
          title={`Overtime Record: ${selectedDetail.employee_name}`}
          subtitle={`${selectedDetail.employee_code} • ${selectedDetail.date}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147]">
              <div>
                <span className="text-slate-400">Standard Shift Hours</span>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">{selectedDetail.regular_hours} hours</p>
              </div>
              <div>
                <span className="text-slate-400">Actual Hours Worked</span>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">{selectedDetail.actual_hours} hours</p>
              </div>
              <div>
                <span className="text-slate-400">Overtime Hours</span>
                <p className="font-bold text-blue-500 text-sm mt-1">{selectedDetail.ot_hours} hours</p>
              </div>
              <div>
                <span className="text-slate-400">Total Calculated Payment</span>
                <p className="font-bold text-emerald-500 text-sm mt-1">${Number(selectedDetail.payment).toFixed(2)}</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147]">
              <span className="text-slate-400">Approval / Reason Notes</span>
              <p className="text-slate-800 dark:text-slate-200 mt-1">{selectedDetail.notes || 'No specific notes recorded.'}</p>
              {selectedDetail.approved_by && (
                <p className="text-[11px] text-slate-400 mt-2">
                  Reviewed by: <strong className="text-slate-300">{selectedDetail.approved_by}</strong>
                </p>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
