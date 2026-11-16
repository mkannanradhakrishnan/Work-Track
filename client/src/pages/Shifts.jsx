import React, { useState, useEffect } from 'react';
import {
  Clock,
  Plus,
  Edit,
  Trash2,
  Users,
  Moon,
  Sun,
  Coffee,
  CheckCircle,
  AlertCircle,
  Bell
} from 'lucide-react';
import { api } from '../services/api';
import Modal from '../components/Modal';

export default function Shifts({ onShowToast }) {
  const [shifts, setShifts] = useState([]);
  const [allEmployees, setAllEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingShift, setEditingShift] = useState(null);
  const [managingTeamShift, setManagingTeamShift] = useState(null);
  const [teamSearch, setTeamSearch] = useState('');
  const [selectedAddEmpId, setSelectedAddEmpId] = useState('');
  const [notifyingShiftId, setNotifyingShiftId] = useState(null);

  const handleNotifyShiftReminders = async (shiftId = 'all') => {
    try {
      setNotifyingShiftId(shiftId);
      const res = await api.notifyShiftReminders({ shift_id: shiftId });
      if (res.success) {
        if (onShowToast) onShowToast(res.message, 'success');
        fetchShifts();
      } else {
        if (onShowToast) onShowToast(res.error || 'Failed to dispatch reminders', 'error');
      }
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    } finally {
      setNotifyingShiftId(null);
    }
  };

  const [formData, setFormData] = useState({
    name: 'General Shift',
    start_time: '09:00',
    end_time: '18:00',
    break_duration_mins: 60,
    working_hours: 8,
    grace_period_mins: 15,
    is_overnight: false,
    weekly_holidays: ['Sat', 'Sun'],
    color: '#3B82F6',
    description: 'Corporate business hours'
  });

  useEffect(() => {
    fetchShifts();
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const res = await api.getEmployees();
      if (res.success) setAllEmployees(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleReassignEmployee = async (employeeId, targetShiftId) => {
    try {
      const emp = allEmployees.find(e => e.id === employeeId);
      if (!emp) return;
      const res = await api.updateEmployee(employeeId, {
        ...emp,
        assigned_shift_id: targetShiftId
      });
      if (res.success) {
        if (onShowToast) onShowToast(`Shift changed for ${emp.full_name}`, 'success');
        fetchShifts();
        fetchEmployees();
      }
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    }
  };

  const handleAddEmployeeToShift = async () => {
    if (!selectedAddEmpId || !managingTeamShift) return;
    await handleReassignEmployee(selectedAddEmpId, managingTeamShift.id);
    setSelectedAddEmpId('');
  };

  const fetchShifts = async () => {
    try {
      setLoading(true);
      const res = await api.getShifts();
      if (res.success) {
        setShifts(res.data);
      }
    } catch (err) {
      console.error(err);
      if (onShowToast) onShowToast('Failed to load shifts', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveShift = async (e) => {
    e.preventDefault();
    try {
      if (editingShift) {
        const res = await api.updateShift(editingShift.id, formData);
        if (res.success) {
          if (onShowToast) onShowToast('Shift updated successfully!', 'success');
        }
      } else {
        const res = await api.createShift(formData);
        if (res.success) {
          if (onShowToast) onShowToast('New shift created!', 'success');
        }
      }
      setModalOpen(false);
      setEditingShift(null);
      fetchShifts();
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    }
  };

  const handleOpenEdit = (shift) => {
    setEditingShift(shift);
    setFormData({
      name: shift.name,
      start_time: shift.start_time,
      end_time: shift.end_time,
      break_duration_mins: shift.break_duration_mins,
      working_hours: shift.working_hours,
      grace_period_mins: shift.grace_period_mins,
      is_overnight: shift.is_overnight,
      weekly_holidays: shift.weekly_holidays || ['Sat', 'Sun'],
      color: shift.color || '#3B82F6',
      description: shift.description || ''
    });
    setModalOpen(true);
  };

  const handleDeleteShift = async (id, name) => {
    if (!window.confirm(`Delete shift "${name}"? Assigned employees will be safely reassigned.`)) return;
    try {
      const res = await api.deleteShift(id);
      if (res.success) {
        if (onShowToast) onShowToast(`Shift "${name}" deleted.`, 'info');
        fetchShifts();
      }
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    }
  };

  const allDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const toggleHoliday = (d) => {
    const list = [...(formData.weekly_holidays || [])];
    const idx = list.indexOf(d);
    if (idx >= 0) list.splice(idx, 1);
    else list.push(d);
    setFormData({ ...formData, weekly_holidays: list });
  };

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Shift scheduling & management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Configure shifts, timings, grace periods, overnight rotations and calculate late entries automatically.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => handleNotifyShiftReminders('all')}
            disabled={notifyingShiftId === 'all'}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 shadow-sm transition-colors disabled:opacity-50"
          >
            <Bell className="w-4 h-4" />
            <span>{notifyingShiftId === 'all' ? 'Broadcasting...' : 'Notify All Shifts to Punch'}</span>
          </button>

          <button
            onClick={() => {
              setEditingShift(null);
              setFormData({
                name: '',
                start_time: '09:00',
                end_time: '18:00',
                break_duration_mins: 60,
                working_hours: 8,
                grace_period_mins: 15,
                is_overnight: false,
                weekly_holidays: ['Sat', 'Sun'],
                color: '#3B82F6',
                description: ''
              });
              setModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add new shift</span>
          </button>
        </div>
      </div>

      {/* Shifts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {shifts.map((shift) => (
          <div
            key={shift.id}
            className="p-6 rounded-xl border bg-white dark:bg-[#131C2E] border-slate-200/80 dark:border-[#223147] shadow-sm flex flex-col justify-between hover:border-blue-500/50 transition-all"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span
                  style={{ backgroundColor: `${shift.color || '#3B82F6'}20`, color: shift.color || '#3B82F6' }}
                  className="px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider"
                >
                  {shift.name}
                </span>
                {shift.is_overnight && (
                  <span className="flex items-center gap-1 text-[11px] text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
                    <Moon className="w-3 h-3" />
                    Overnight
                  </span>
                )}
              </div>

              <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-2 flex items-baseline gap-2">
                <span>{shift.start_time} – {shift.end_time}</span>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {shift.description || `${shift.working_hours} hours standard workday`}
              </p>

              <div className="mt-5 space-y-2 text-xs border-t border-slate-100 dark:border-[#1E2B3E] pt-4">
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <Clock className="w-3.5 h-3.5" /> Working hours
                  </span>
                  <span className="font-semibold">{shift.working_hours} hrs</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <Coffee className="w-3.5 h-3.5" /> Break duration
                  </span>
                  <span>{shift.break_duration_mins} mins</span>
                </div>
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <AlertCircle className="w-3.5 h-3.5" /> Grace period
                  </span>
                  <span className="text-amber-500 font-medium">{shift.grace_period_mins} mins</span>
                </div>
                <div className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                  <span className="flex items-center gap-1.5 text-slate-400">
                    <Users className="w-3.5 h-3.5" /> Assigned team
                  </span>
                  <button
                    onClick={() => setManagingTeamShift(shift)}
                    className="font-bold text-blue-500 hover:text-blue-400 hover:underline flex items-center gap-1"
                  >
                    <span>{shift.assignedCount || 0} employees</span>
                    <span>&rsaquo;</span>
                  </button>
                </div>
              </div>

              {/* Real-time Punch Status & Notify Action */}
              <div className="mt-4 p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B101D] border border-slate-100 dark:border-[#1E2B3E] space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Today's Punches:</span>
                  <span className="font-semibold text-emerald-400">
                    {shift.punchedInCount || 0} In • <span className="text-amber-400">{shift.unpunchedCount || 0} Pending</span>
                  </span>
                </div>
                <button
                  onClick={() => handleNotifyShiftReminders(shift.id)}
                  disabled={notifyingShiftId === shift.id || (shift.assignedCount > 0 && shift.unpunchedCount === 0)}
                  className="w-full py-1.5 px-2.5 rounded-md bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-400 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-all disabled:opacity-40"
                  title="Dispatch in-app & SMS punch reminders to all scheduled employees who haven't clocked in yet"
                >
                  <Bell className="w-3 h-3" />
                  {notifyingShiftId === shift.id ? 'Sending...' : shift.unpunchedCount === 0 && shift.assignedCount > 0 ? 'All Employees Punched' : `Notify ${shift.unpunchedCount || 0} Pending`}
                </button>
              </div>
            </div>

            <div className="pt-5 mt-4 border-t border-slate-100 dark:border-[#1E2B3E] flex items-center justify-between text-xs">
              <button
                onClick={() => setManagingTeamShift(shift)}
                className="text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1"
              >
                <Users className="w-3.5 h-3.5" /> Manage Team
              </button>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => handleOpenEdit(shift)}
                  className="text-slate-400 hover:text-blue-500 transition-colors flex items-center gap-1"
                >
                  <Edit className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  onClick={() => handleDeleteShift(shift.id, shift.name)}
                  className="text-slate-400 hover:text-rose-500 transition-colors flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Shift Form Modal */}
      {modalOpen && (
        <Modal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editingShift ? `Edit Shift: ${editingShift.name}` : 'Create New Shift'}
          subtitle="Configure hours, break allowance and grace periods"
        >
          <form onSubmit={handleSaveShift} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 mb-1">Shift Name *</label>
                <input
                  type="text"
                  placeholder="Morning Shift"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Badge Color</label>
                <input
                  type="text"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 mb-1">Start Time (24h or HH:mm) *</label>
                <input
                  type="time"
                  value={formData.start_time}
                  onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                  required
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">End Time (24h or HH:mm) *</label>
                <input
                  type="time"
                  value={formData.end_time}
                  onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                  required
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-slate-400 mb-1">Working Hours</label>
                <input
                  type="number"
                  value={formData.working_hours}
                  onChange={(e) => setFormData({ ...formData, working_hours: parseFloat(e.target.value) || 8 })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Break Duration (mins)</label>
                <input
                  type="number"
                  value={formData.break_duration_mins}
                  onChange={(e) => setFormData({ ...formData, break_duration_mins: parseInt(e.target.value, 10) || 60 })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Grace Period (mins)</label>
                <input
                  type="number"
                  value={formData.grace_period_mins}
                  onChange={(e) => setFormData({ ...formData, grace_period_mins: parseInt(e.target.value, 10) || 15 })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Weekly Holidays Selection */}
            <div>
              <label className="block text-slate-400 mb-1.5">Weekly Holidays</label>
              <div className="flex flex-wrap gap-2">
                {allDays.map((d) => {
                  const isHol = (formData.weekly_holidays || []).includes(d);
                  return (
                    <button
                      type="button"
                      key={d}
                      onClick={() => toggleHoliday(d)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                        isHol
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-[#0E1626] text-slate-400 border border-slate-200 dark:border-[#223147] hover:text-white'
                      }`}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-[#0E1626] rounded-lg border border-slate-200 dark:border-[#223147]">
              <input
                type="checkbox"
                id="is_overnight"
                checked={formData.is_overnight}
                onChange={(e) => setFormData({ ...formData, is_overnight: e.target.checked })}
                className="w-4 h-4 rounded text-blue-600"
              />
              <label htmlFor="is_overnight" className="text-slate-300 font-medium cursor-pointer">
                Overnight Shift (Crosses midnight, e.g. 10:00 PM to 06:00 AM next day)
              </label>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Description / Notes</label>
              <textarea
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
              ></textarea>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 border rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
              >
                Save Shift Configuration
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Team Assignment & Shift Change Modal */}
      {managingTeamShift && (
        <Modal
          isOpen={!!managingTeamShift}
          onClose={() => setManagingTeamShift(null)}
          title={`Assigned Team & Shift Changes: ${managingTeamShift.name}`}
          subtitle={`${managingTeamShift.start_time} - ${managingTeamShift.end_time} • ${allEmployees.filter(e => e.assigned_shift_id === managingTeamShift.id).length} assigned employees`}
        >
          <div className="space-y-4 text-xs">
            {/* Add Employee to this Shift Control */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="w-full sm:w-auto">
                <span className="font-semibold text-slate-900 dark:text-white block">Assign Staff to this Shift</span>
                <span className="text-[11px] text-slate-400">Select any employee to transfer them into {managingTeamShift.name}</span>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <select
                  value={selectedAddEmpId}
                  onChange={(e) => setSelectedAddEmpId(e.target.value)}
                  className="px-3 py-1.5 bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 text-xs focus:outline-none"
                >
                  <option value="">Select employee...</option>
                  {allEmployees
                    .filter(e => e.assigned_shift_id !== managingTeamShift.id)
                    .map(e => (
                      <option key={e.id} value={e.id}>
                        {e.full_name} ({e.id} - {e.department})
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddEmployeeToShift}
                  disabled={!selectedAddEmpId}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-lg font-semibold whitespace-nowrap"
                >
                  Transfer In
                </button>
              </div>
            </div>

            {/* Search Team */}
            <div className="relative">
              <input
                type="text"
                placeholder="Search assigned employees by name or ID..."
                value={teamSearch}
                onChange={(e) => setTeamSearch(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 text-xs focus:outline-none"
              />
            </div>

            {/* List of currently assigned employees */}
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-[#1E2B3E] border border-slate-200 dark:border-[#223147] rounded-xl">
              {allEmployees
                .filter(e => e.assigned_shift_id === managingTeamShift.id)
                .filter(e => !teamSearch || e.full_name.toLowerCase().includes(teamSearch.toLowerCase()) || e.id.toLowerCase().includes(teamSearch.toLowerCase()))
                .map((emp) => (
                  <div key={emp.id} className="p-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-[#162238] transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-7 h-7 rounded-full bg-blue-500/10 text-blue-500 font-bold flex items-center justify-center text-xs">
                        {emp.full_name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white block">{emp.full_name}</span>
                        <span className="text-[11px] text-slate-400">{emp.id} • {emp.department} • {emp.designation}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400">Shift Change &rarr;</span>
                      <select
                        onChange={(e) => {
                          if (e.target.value && e.target.value !== managingTeamShift.id) {
                            handleReassignEmployee(emp.id, e.target.value);
                          }
                        }}
                        defaultValue={managingTeamShift.id}
                        className="px-2 py-1 bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-[#223147] rounded text-xs text-slate-700 dark:text-slate-300 focus:outline-none"
                      >
                        {shifts.map(s => (
                          <option key={s.id} value={s.id}>{s.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setManagingTeamShift(null)}
                className="px-4 py-2 bg-slate-800 text-slate-200 rounded-lg hover:bg-slate-700 font-medium"
              >
                Done
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
