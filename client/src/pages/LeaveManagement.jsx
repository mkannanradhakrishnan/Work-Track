import React, { useState, useEffect } from 'react';
import {
  Download,
  Plus,
  Search,
  CheckCircle,
  XCircle,
  Calendar,
  ArrowRight,
  Palmtree,
  UserCheck,
  Sliders,
  Sparkles,
  Clock
} from 'lucide-react';
import { api } from '../services/api';
import StatCard from '../components/StatCard';
import Modal from '../components/Modal';

export default function LeaveManagement({ onShowToast, onBadgeUpdate }) {
  const [leaves, setLeaves] = useState([]);
  const [stats, setStats] = useState({
    onLeaveToday: 8,
    pendingCount: 6,
    approvedCount: 14,
    approvedDays: 28,
    declinedCount: 2
  });
  const [employeeBalances, setEmployeeBalances] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedMonth, setSelectedMonth] = useState('2026-11');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Modals & Application Form
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [selectedLeaveDetail, setSelectedLeaveDetail] = useState(null);
  const [allocateModalOpen, setAllocateModalOpen] = useState(false);
  const [allocateForm, setAllocateForm] = useState({
    employee_id: 'all',
    allocated_paid_leaves: 18
  });
  const [allocatingLoading, setAllocatingLoading] = useState(false);

  const [form, setForm] = useState({
    employee_id: 'WT-002',
    leave_type: 'Annual leave',
    start_date: '2026-11-16',
    end_date: '2026-11-17',
    reason: '',
    is_paid: true
  });

  useEffect(() => {
    fetchLeaves();
    fetchEmployees();
  }, [selectedMonth, typeFilter, statusFilter]);

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      const res = await api.getLeaves({
        month: selectedMonth,
        leaveType: typeFilter,
        status: statusFilter
      });
      if (res.success) {
        setLeaves(res.data);
        if (res.employeeBalances) setEmployeeBalances(res.employeeBalances);
        if (res.stats) {
          setStats(res.stats);
          if (onBadgeUpdate) onBadgeUpdate(res.stats.pendingCount);
        }
      }
    } catch (err) {
      console.error(err);
      if (onShowToast) onShowToast('Failed to load leave requests', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await api.getEmployees();
      if (res.success) setEmployees(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAllocatePaidLeaves = async (e) => {
    e.preventDefault();
    setAllocatingLoading(true);
    try {
      const res = await api.allocatePaidLeaves(allocateForm);
      if (res.success) {
        if (onShowToast) onShowToast(res.message || 'Paid leave quota successfully updated!', 'success');
        setAllocateModalOpen(false);
        fetchLeaves();
        fetchEmployees();
      } else {
        if (onShowToast) onShowToast(res.error || 'Failed to update leave quota', 'error');
      }
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    } finally {
      setAllocatingLoading(false);
    }
  };

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    if (!form.reason) {
      if (onShowToast) onShowToast('Please provide a reason for the leave.', 'error');
      return;
    }
    try {
      const res = await api.applyLeave(form);
      if (res.success) {
        if (onShowToast) onShowToast('Leave request submitted successfully!', 'success');
        setApplyModalOpen(false);
        setForm({
          ...form,
          reason: ''
        });
        fetchLeaves();
      }
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      const res = await api.updateLeaveStatus(id, {
        status,
        reviewed_by: 'Alex Morgan'
      });
      if (res.success) {
        if (onShowToast) onShowToast(`Leave request ${status.toLowerCase()}!`, 'success');
        fetchLeaves();
      }
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    }
  };

  const filteredLeaves = leaves.filter((l) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      l.employee_name?.toLowerCase().includes(q) ||
      l.employee_code?.toLowerCase().includes(q) ||
      l.reason?.toLowerCase().includes(q) ||
      l.leave_type?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Leave management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Support time away while keeping your team moving.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#223147] bg-white dark:bg-[#131C2E] text-slate-700 dark:text-slate-200 shadow-sm"
          >
            <option value="2026-11">November 2026</option>
            <option value="2026-10">October 2026</option>
            <option value="2026-09">September 2026</option>
          </select>

          <button
            onClick={() => setAllocateModalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-[#223147] bg-white dark:bg-[#131C2E] hover:bg-slate-50 dark:hover:bg-[#162238] text-slate-700 dark:text-slate-200 shadow-sm transition-colors"
            title="Configure and assign annual paid leave quotas for staff"
          >
            <Sliders className="w-3.5 h-3.5 text-blue-400" />
            <span>Set Paid Leaves</span>
          </button>

          <button
            onClick={() => setApplyModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Apply for employee</span>
          </button>
        </div>
      </div>

      {/* 4 Stat Cards Row - Exactly matches Screen 6 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="On leave today"
          value={stats.onLeaveToday || 8}
          subtext="Across 5 departments"
          trendType="neutral"
          dotColor="bg-blue-400"
        />
        <StatCard
          title="Pending requests"
          value={stats.pendingCount || 6}
          subtext="Awaiting your approval"
          trendType="amber"
          dotColor="bg-amber-400"
        />
        <StatCard
          title="Approved this month"
          value={stats.approvedCount || 14}
          subtext={`${stats.approvedDays || 28} leave days approved`}
          trendType="positive"
          dotColor="bg-emerald-400"
        />
        <StatCard
          title="Declined this month"
          value={stats.declinedCount || 2}
          subtext="Employees notified"
          trendType="negative"
          dotColor="bg-rose-400"
        />
      </div>

      {/* Table Card */}
      <div className="bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl shadow-sm overflow-hidden">
        {/* Filter Controls Row */}
        <div className="p-5 border-b border-slate-100 dark:border-[#1E2B3E] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Leave requests
          </h3>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search employee"
                className="w-48 pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-700 dark:text-slate-200 placeholder-slate-400 focus:outline-none"
              />
            </div>

            {/* Leave Type */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="All">All leave types</option>
              <option value="Annual leave">Annual leave</option>
              <option value="Sick leave">Sick leave</option>
              <option value="Casual leave">Casual leave</option>
              <option value="Unpaid leave">Unpaid leave</option>
            </select>

            {/* Status */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="All">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Declined">Declined</option>
            </select>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-[#1E2B3E] text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-[#0F1626]">
                <th className="py-3 px-6">EMPLOYEE</th>
                <th className="py-3 px-4">LEAVE TYPE</th>
                <th className="py-3 px-4">DATES</th>
                <th className="py-3 px-4">DAYS</th>
                <th className="py-3 px-4">PAID LEAVE BALANCE</th>
                <th className="py-3 px-4">REASON</th>
                <th className="py-3 px-4">STATUS</th>
                <th className="py-3 px-6 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E2B3E]">
              {filteredLeaves.map((l) => (
                <tr
                  key={l.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-[#162238] transition-colors"
                >
                  {/* Employee */}
                  <td className="py-3.5 px-6">
                    <span className="font-semibold text-slate-900 dark:text-white block">
                      {l.employee_name}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {l.employee_code} • {l.department}
                    </span>
                  </td>

                  {/* Leave Type */}
                  <td className="py-3.5 px-4 text-slate-800 dark:text-slate-200 font-medium">
                    <div className="flex items-center gap-1.5">
                      <span>{l.leave_type}</span>
                      {l.is_paid && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                          Paid
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Dates */}
                  <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                    {l.start_date === l.end_date ? l.start_date : `${l.start_date} – ${l.end_date}`}
                  </td>

                  {/* Days */}
                  <td className="py-3.5 px-4 font-semibold text-slate-800 dark:text-slate-200">
                    {l.days_count}
                  </td>

                  {/* Paid Leave Balance */}
                  <td className="py-3.5 px-4">
                    <div className="flex flex-col gap-0.5">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-bold w-fit ${
                        (l.remaining_paid_leaves ?? 15) > 5
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : (l.remaining_paid_leaves ?? 15) > 0
                          ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                          : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                      }`}>
                        <Palmtree className="w-3 h-3" />
                        {l.remaining_paid_leaves ?? 15} Days Left
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Used: {l.used_paid_leaves ?? 2} / Total: {l.allocated_paid_leaves ?? 18}
                      </span>
                    </div>
                  </td>

                  {/* Reason */}
                  <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 max-w-xs truncate">
                    {l.reason}
                  </td>

                  {/* Status */}
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        l.status === 'Approved'
                          ? 'bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20'
                          : l.status === 'Pending'
                          ? 'bg-amber-500/10 text-amber-500 dark:text-amber-400 border border-amber-500/20'
                          : 'bg-rose-500/10 text-rose-500 dark:text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      {l.status}
                    </span>
                  </td>

                  {/* Action */}
                  <td className="py-3.5 px-6 text-right">
                    {l.status === 'Pending' ? (
                      <div className="flex items-center justify-end gap-2 text-xs">
                        <button
                          onClick={() => handleUpdateStatus(l.id, 'Approved')}
                          className="px-2.5 py-1 rounded bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 font-medium border border-emerald-500/20"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(l.id, 'Declined')}
                          className="px-2.5 py-1 rounded bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 font-medium border border-rose-500/20"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setSelectedLeaveDetail(l)}
                        className="text-xs text-blue-500 hover:text-blue-600 font-medium flex items-center justify-end gap-1 ml-auto"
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

        <div className="px-6 py-4 border-t border-slate-100 dark:border-[#1E2B3E] text-xs text-slate-400">
          Showing 1-{filteredLeaves.length} of {filteredLeaves.length} requests
        </div>
      </div>

      {/* Bottom Row Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl border bg-white dark:bg-[#131C2E] border-slate-200/80 dark:border-[#223147]">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Upcoming leave</h3>
          <p className="text-xs text-slate-400 mt-0.5">Next 7 days • Approved requests only</p>
          <div className="space-y-3 mt-4 text-xs">
            <div className="p-3 rounded-lg border border-slate-100 dark:border-[#1E2B3E] flex items-center justify-between">
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-200">Maya Patel (WT-004)</span>
                <p className="text-[11px] text-slate-400 mt-0.5">Annual leave: 19–20 Nov 2026 (2 days)</p>
              </div>
              <span className="text-[11px] text-purple-400 font-medium">Design</span>
            </div>
            <div className="p-3 rounded-lg border border-slate-100 dark:border-[#1E2B3E] flex items-center justify-between">
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-200">Olivia Martinez (WT-006)</span>
                <p className="text-[11px] text-slate-400 mt-0.5">Casual leave: 12–13 Nov 2026 (2 days)</p>
              </div>
              <span className="text-[11px] text-purple-400 font-medium">Finance</span>
            </div>
          </div>
        </div>

        <div className="p-6 rounded-xl border bg-white dark:bg-[#131C2E] border-slate-200/80 dark:border-[#223147] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Apply on behalf of an employee
              </h3>
              <span className="text-[11px] text-slate-400 font-mono">Admin entry</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Managers and HR administrators can schedule planned vacations, sick leaves, or personal absences with real-time payroll reconciliation.
            </p>
          </div>
          <div className="pt-4">
            <button
              onClick={() => setApplyModalOpen(true)}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20"
            >
              Open Application Form
            </button>
          </div>
        </div>
      </div>

      {/* Apply Leave Modal */}
      {applyModalOpen && (
        <Modal
          isOpen={applyModalOpen}
          onClose={() => setApplyModalOpen(false)}
          title="Apply Leave for Employee"
          subtitle="Submit formal leave request for approval and payroll tracking"
        >
          {(() => {
            const selectedEmpBalance = employeeBalances.find(b => b.id === form.employee_id) || { allocated: 18, used: 2, remaining: 16 };
            const startD = new Date(form.start_date);
            const endD = new Date(form.end_date);
            const requestedDays = !isNaN(startD) && !isNaN(endD)
              ? Math.max(1, Math.ceil(Math.abs(endD - startD) / (1000 * 60 * 60 * 24)) + 1)
              : 1;
            const remainingAfter = form.leave_type !== 'Unpaid leave'
              ? Math.max(0, selectedEmpBalance.remaining - requestedDays)
              : selectedEmpBalance.remaining;

            return (
              <form onSubmit={handleApplyLeave} className="space-y-4 text-xs">
                {/* Live Leave Balance Preview Pill */}
                <div className="p-3.5 rounded-xl bg-gradient-to-r from-blue-900/20 to-indigo-900/20 border border-blue-500/30 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center text-blue-400">
                      <Palmtree className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Current Leave Quota</span>
                      <span className="font-bold text-white text-xs">
                        {selectedEmpBalance.remaining} Days Remaining <span className="text-slate-400 font-normal">({selectedEmpBalance.used} used of {selectedEmpBalance.allocated})</span>
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">After This Leave</span>
                    <span className={`font-bold text-xs ${remainingAfter > 3 ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {remainingAfter} Days Left (-{form.leave_type !== 'Unpaid leave' ? requestedDays : 0}d)
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-400 mb-1">Employee</label>
                    <select
                      value={form.employee_id}
                      onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
                      className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                    >
                      {employees.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.full_name} ({e.id} - {e.department})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">Leave Type</label>
                    <select
                      value={form.leave_type}
                      onChange={(e) => setForm({ ...form, leave_type: e.target.value })}
                      className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                    >
                      <option value="Annual leave">Annual leave (Paid)</option>
                      <option value="Sick leave">Sick leave (Paid)</option>
                      <option value="Casual leave">Casual leave (Paid)</option>
                      <option value="Unpaid leave">Unpaid leave (Salary deduction applies)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-400 mb-1">Start Date</label>
                    <input
                      type="date"
                      value={form.start_date}
                      onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                      className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">End Date</label>
                    <input
                      type="date"
                      value={form.end_date}
                      onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                      className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Reason for Leave *</label>
                  <textarea
                    rows={3}
                    placeholder="Medical appointment, family commitment, planned travel..."
                    value={form.reason}
                    onChange={(e) => setForm({ ...form, reason: e.target.value })}
                    required
                    className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                  ></textarea>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <button
                    type="button"
                    onClick={() => setApplyModalOpen(false)}
                    className="px-4 py-2 border rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
                  >
                    Submit Leave Application
                  </button>
                </div>
              </form>
            );
          })()}
        </Modal>
      )}

      {/* Allocate Paid Leaves Modal */}
      {allocateModalOpen && (
        <Modal
          isOpen={allocateModalOpen}
          onClose={() => setAllocateModalOpen(false)}
          title="Configure Employee Paid Leaves"
          subtitle="Set annual paid leave quotas and monitor remaining leave balances"
        >
          <form onSubmit={handleAllocatePaidLeaves} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-400 mb-1">Target Employee *</label>
              <select
                value={allocateForm.employee_id}
                onChange={(e) => {
                  const empId = e.target.value;
                  const curBal = employeeBalances.find(b => b.id === empId);
                  setAllocateForm({
                    ...allocateForm,
                    employee_id: empId,
                    allocated_paid_leaves: curBal ? curBal.allocated : 18
                  });
                }}
                className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
              >
                <option value="all">🌟 All Employees (Company-wide Policy)</option>
                {employees.map((e) => {
                  const bal = employeeBalances.find(b => b.id === e.id);
                  return (
                    <option key={e.id} value={e.id}>
                      {e.full_name} ({e.id}) — Quota: {bal?.allocated ?? 18}d (Left: {bal?.remaining ?? 15}d)
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Number of Paid Leaves (Annual Quota) *</label>
              <input
                type="number"
                min="0"
                max="100"
                value={allocateForm.allocated_paid_leaves}
                onChange={(e) => setAllocateForm({ ...allocateForm, allocated_paid_leaves: Number(e.target.value) })}
                required
                className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white font-mono"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Standard corporate policies typically allocate 18 to 24 paid leave days per year.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <button
                type="button"
                onClick={() => setAllocateModalOpen(false)}
                className="px-4 py-2 border rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={allocatingLoading}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold disabled:opacity-50"
              >
                {allocatingLoading ? 'Saving...' : 'Save Paid Leave Quota'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Leave Detail Modal */}
      {selectedLeaveDetail && (
        <Modal
          isOpen={!!selectedLeaveDetail}
          onClose={() => setSelectedLeaveDetail(null)}
          title={`Leave Request: ${selectedLeaveDetail.employee_name}`}
          subtitle={`${selectedLeaveDetail.employee_code} • ${selectedLeaveDetail.department}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147]">
              <div>
                <span className="text-slate-400">Leave Type</span>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">{selectedLeaveDetail.leave_type}</p>
              </div>
              <div>
                <span className="text-slate-400">Total Duration</span>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">{selectedLeaveDetail.days_count} working days</p>
              </div>
              <div>
                <span className="text-slate-400">Effective Dates</span>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">{selectedLeaveDetail.start_date} to {selectedLeaveDetail.end_date}</p>
              </div>
              <div>
                <span className="text-slate-400">Remaining Paid Leave</span>
                <p className="font-semibold text-emerald-400 mt-1">
                  {selectedLeaveDetail.remaining_paid_leaves !== undefined ? `${selectedLeaveDetail.remaining_paid_leaves} days left` : '15 days left'}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147]">
              <span className="text-slate-400">Reason</span>
              <p className="text-slate-800 dark:text-slate-200 mt-1">{selectedLeaveDetail.reason}</p>
              {selectedLeaveDetail.reviewed_by && (
                <p className="text-[11px] text-slate-400 mt-2">
                  Reviewed by: <strong className="text-slate-300">{selectedLeaveDetail.reviewed_by}</strong>
                </p>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
