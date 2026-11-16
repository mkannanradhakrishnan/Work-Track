import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  Send,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { api } from '../services/api';
import StatCard from '../components/StatCard';
import Modal from '../components/Modal';

export default function SMSNotifications({ onShowToast }) {
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    sent: 0,
    failed: 0,
    pending: 0
  });
  const [employees, setEmployees] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Modals
  const [manualModal, setManualModal] = useState(false);
  const [testModal, setTestModal] = useState(false);

  // Manual SMS Form
  const [manualForm, setManualForm] = useState({
    employeeId: '',
    phone: '',
    messageBody: ''
  });

  // Test Absence SMS Form
  const [testForm, setTestForm] = useState({
    employeeId: 'WT-005',
    dateFor: new Date().toISOString().split('T')[0],
    shiftName: 'Evening Shift'
  });

  useEffect(() => {
    fetchLogs();
    fetchEmployees();
  }, [statusFilter]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await api.getSmsLogs({ status: statusFilter });
      if (res.success) {
        setLogs(res.data);
        if (res.stats) setStats(res.stats);
      }
    } catch (err) {
      console.error(err);
      if (onShowToast) onShowToast('Failed to load SMS notification logs', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const [empRes, shiftRes] = await Promise.all([
        api.getEmployees(),
        api.getShifts()
      ]);
      if (empRes.success) {
        setEmployees(empRes.data);
        if (empRes.data.length > 0) {
          setManualForm(prev => ({
            ...prev,
            employeeId: empRes.data[0].id,
            phone: empRes.data[0].phone || '+1 (555) 012-3401'
          }));
        }
      }
      if (shiftRes.success) setShifts(shiftRes.data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSendManualSms = async (e) => {
    e.preventDefault();
    if (!manualForm.messageBody) {
      if (onShowToast) onShowToast('Message body cannot be empty', 'error');
      return;
    }

    try {
      const res = await api.sendManualSms(manualForm);
      if (res.success) {
        if (onShowToast) onShowToast('SMS dispatched successfully!', 'success');
        setManualModal(false);
        setManualForm({ ...manualForm, messageBody: '' });
        fetchLogs();
      } else {
        if (onShowToast) onShowToast(res.error || 'Failed to dispatch SMS', 'error');
      }
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    }
  };

  const handleTriggerTestAbsence = async (e) => {
    e.preventDefault();
    try {
      const res = await api.testAbsenceSms(testForm);
      if (res.success) {
        if (onShowToast) onShowToast('Absence SMS dispatched to employee!', 'success');
        setTestModal(false);
        fetchLogs();
      } else if (res.duplicate) {
        if (onShowToast) onShowToast(res.message, 'info');
        setTestModal(false);
      } else {
        if (onShowToast) onShowToast(res.error || 'Failed to dispatch absence SMS', 'error');
      }
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    }
  };

  const filteredLogs = logs.filter((l) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      l.employee_name?.toLowerCase().includes(q) ||
      l.phone?.includes(q) ||
      l.message_body?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            SMS notification system
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Automated absence alerts, shift reminders and manual team dispatches with duplicate prevention.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setTestModal(true)}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#223147] bg-white dark:bg-[#131C2E] hover:bg-slate-50 dark:hover:bg-[#162238] text-slate-700 dark:text-slate-200 shadow-sm transition-colors"
          >
            <Smartphone className="w-3.5 h-3.5 text-slate-400" />
            <span>Test absence SMS workflow</span>
          </button>

          <button
            onClick={() => setManualModal(true)}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20 transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>Send manual SMS</span>
          </button>
        </div>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total messages sent"
          value={stats.total || logs.length}
          subtext="Lifetime outbound notices"
          trendType="neutral"
          dotColor="bg-blue-400"
        />
        <StatCard
          title="Delivered / Sent"
          value={stats.sent || logs.filter(l => l.status === 'Sent').length}
          subtext="100% gateway confirmation"
          trendType="positive"
          dotColor="bg-emerald-400"
        />
        <StatCard
          title="Failed dispatches"
          value={stats.failed || 0}
          subtext="Invalid number or DLT mismatch"
          trendType="negative"
          dotColor="bg-rose-400"
        />
        <StatCard
          title="Duplicate prevention"
          value="Active"
          subtext="Locks double absence SMS per date"
          trendType="purple"
          dotColor="bg-purple-400"
        />
      </div>

      {/* Workflow Explanation Banner */}
      <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-blue-400 shrink-0" />
          <div>
            <span className="font-bold text-white block">Automated Absence Workflow Engine</span>
            <span className="text-slate-400 text-[11px]">
              Shift start + 15 min grace period &rarr; Employee unpunched &rarr; Marked Absent &rarr; Backend triggers SMS &rarr; Duplicate lock stored.
            </span>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 whitespace-nowrap">
          Twilio / MSG91 Ready
        </span>
      </div>

      {/* SMS Logs Table Card */}
      <div className="bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-[#1E2B3E] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              SMS dispatch history
            </h3>
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-[#1E2B3E] text-slate-400">
              {filteredLogs.length} entries
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search recipient or content"
                className="w-52 pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-700 dark:text-slate-200 placeholder-slate-400 focus:outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="All">All statuses</option>
              <option value="Sent">Sent</option>
              <option value="Failed">Failed</option>
              <option value="Pending">Pending</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-[#1E2B3E] text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-[#0F1626]">
                <th className="py-3 px-6">EMPLOYEE / RECIPIENT</th>
                <th className="py-3 px-4">PHONE NUMBER</th>
                <th className="py-3 px-4">MESSAGE TYPE</th>
                <th className="py-3 px-4">DATE FOR</th>
                <th className="py-3 px-4">MESSAGE CONTENT</th>
                <th className="py-3 px-4">GATEWAY STATUS</th>
                <th className="py-3 px-6 text-right">SENT AT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E2B3E]">
              {filteredLogs.map((log) => (
                <tr
                  key={log.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-[#162238] transition-colors"
                >
                  <td className="py-3.5 px-6">
                    <span className="font-semibold text-slate-900 dark:text-white block">
                      {log.employee_name}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {log.employee_id}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 font-mono text-slate-600 dark:text-slate-300">
                    {log.phone}
                  </td>

                  <td className="py-3.5 px-4 capitalize">
                    <span className={`px-2 py-0.5 rounded-md font-medium text-[11px] ${
                      log.message_type?.includes('reminder')
                        ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                        : log.message_type === 'absence_alert'
                        ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                        : 'bg-slate-100 dark:bg-[#1E2B3E] text-slate-700 dark:text-slate-300'
                    }`}>
                      {log.message_type?.replace(/_/g, ' ')}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-slate-400">
                    {log.date_for}
                  </td>

                  <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 max-w-sm truncate" title={log.message_body}>
                    "{log.message_body}"
                  </td>

                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        log.status === 'Sent'
                          ? 'bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20'
                          : log.status === 'Pending'
                          ? 'bg-amber-500/10 text-amber-500 dark:text-amber-400 border border-amber-500/20'
                          : 'bg-rose-500/10 text-rose-500 dark:text-rose-400 border border-rose-500/20'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {log.status}
                    </span>
                  </td>

                  <td className="py-3.5 px-6 text-right text-slate-400 font-mono text-[11px]">
                    {new Date(log.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manual SMS Modal */}
      {manualModal && (
        <Modal
          isOpen={manualModal}
          onClose={() => setManualModal(false)}
          title="Send Manual SMS Notification"
          subtitle="Dispatch ad-hoc announcement, urgent shift change, or personal reminder"
        >
          <form onSubmit={handleSendManualSms} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 mb-1">Select Employee</label>
                <select
                  value={manualForm.employeeId}
                  onChange={(e) => {
                    const emp = employees.find(emp => emp.id === e.target.value);
                    setManualForm({
                      ...manualForm,
                      employeeId: e.target.value,
                      phone: emp?.phone || manualForm.phone
                    });
                  }}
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
                <label className="block text-slate-400 mb-1">Phone Number (with Country Code)</label>
                <input
                  type="text"
                  value={manualForm.phone}
                  onChange={(e) => setManualForm({ ...manualForm, phone: e.target.value })}
                  required
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Message Content *</label>
              <textarea
                rows={4}
                placeholder="Type your SMS message..."
                value={manualForm.messageBody}
                onChange={(e) => setManualForm({ ...manualForm, messageBody: e.target.value })}
                required
                className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
              ></textarea>
              <span className="text-[10px] text-slate-400 mt-1 block">
                Standard SMS billing applies (160 characters per segment).
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <button
                type="button"
                onClick={() => setManualModal(false)}
                className="px-4 py-2 border rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                Dispatch SMS
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Test Absence Trigger Modal */}
      {testModal && (
        <Modal
          isOpen={testModal}
          onClose={() => setTestModal(false)}
          title="Test Automated Absence SMS Workflow"
          subtitle="Simulates an unexcused absence punch to test SMS notification template and duplicate prevention"
        >
          <form onSubmit={handleTriggerTestAbsence} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 mb-1">Target Employee</label>
                <select
                  value={testForm.employeeId}
                  onChange={(e) => setTestForm({ ...testForm, employeeId: e.target.value })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                >
                  {employees.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.full_name} ({e.id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Absence Date</label>
                <input
                  type="date"
                  value={testForm.dateFor}
                  onChange={(e) => setTestForm({ ...testForm, dateFor: e.target.value })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Shift Name</label>
              <select
                value={testForm.shiftName}
                onChange={(e) => setTestForm({ ...testForm, shiftName: e.target.value })}
                className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
              >
                {shifts.map((s) => (
                  <option key={s.id} value={s.name}>{s.name}</option>
                ))}
              </select>
            </div>

            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
              <p className="font-semibold mb-1">Duplicate Protection Rule Active:</p>
              <p className="text-[11px] text-amber-200/80">
                If an absence message was already sent to this employee for this date, the backend engine will safely prevent duplicate message delivery.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <button
                type="button"
                onClick={() => setTestModal(false)}
                className="px-4 py-2 border rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold flex items-center gap-1.5"
              >
                <Smartphone className="w-3.5 h-3.5" />
                Trigger Test Absence SMS
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
