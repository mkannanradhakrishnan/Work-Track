import React, { useState, useEffect } from 'react';
import {
  Plus,
  Download,
  Search,
  ChevronDown,
  Trash2,
  Edit,
  Eye,
  Check,
  Building,
  Mail,
  Phone,
  Calendar,
  DollarSign
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { api } from '../services/api';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';

export default function Employees({ onShowToast }) {
  const { activeCompany } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5; // Matches screenshot "Showing 1-5 of 128 employees"

  // Modals & Selected Employee
  const [viewingEmployee, setViewingEmployee] = useState(null);
  const [editingEmployee, setEditingEmployee] = useState(null);

  // New Employee Form State
  const [formData, setFormData] = useState({
    id: `${activeCompany?.code || 'WT'}-001`,
    full_name: '',
    email: '',
    phone: '+1 (555) 000-0000',
    department: 'Engineering',
    designation: 'Staff',
    joining_date: new Date().toISOString().split('T')[0],
    salary_type: 'monthly',
    monthly_salary: 3000,
    daily_rate: 136.36,
    standard_hours: 8,
    overtime_rate: 26,
    assigned_shift_id: 'shift-2',
    allocated_paid_leaves: 18,
    status: 'Active'
  });

  useEffect(() => {
    fetchEmployees();
    fetchShifts();
  }, [deptFilter, statusFilter, activeCompany]);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const res = await api.getEmployees({
        department: deptFilter,
        status: statusFilter,
        company_id: activeCompany?.id || ''
      });
      if (res.success) {
        setEmployees(res.data);
      }
    } catch (err) {
      console.error(err);
      if (onShowToast) onShowToast('Failed to load employees', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchShifts = async () => {
    try {
      const res = await api.getShifts();
      if (res.success) setShifts(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  // Filtered list by search
  const filteredEmployees = employees.filter((emp) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      emp.full_name.toLowerCase().includes(q) ||
      emp.id.toLowerCase().includes(q) ||
      emp.email.toLowerCase().includes(q) ||
      emp.department.toLowerCase().includes(q)
    );
  });

  // Pagination calculation
  const totalItems = filteredEmployees.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedEmployees = filteredEmployees.slice(startIndex, startIndex + pageSize);

  const monthlyCount = employees.filter(e => e.salary_type === 'monthly').length;
  const dailyCount = employees.filter(e => e.salary_type === 'daily').length;

  const handleCreateEmployee = async (e) => {
    e.preventDefault();
    if (!formData.full_name || !formData.email) {
      if (onShowToast) onShowToast('Full name and email are required', 'error');
      return;
    }

    try {
      const payload = {
        ...formData,
        company_id: activeCompany?.id || '',
        company_name: activeCompany?.name || ''
      };
      const res = await api.createEmployee(payload);
      if (res.success) {
        if (onShowToast) onShowToast(`Employee ${formData.full_name} added to ${activeCompany?.name || 'company'}!`, 'success');
        fetchEmployees();
        // Reset or increment id
        const prefix = activeCompany?.code || 'WT';
        const parsedDigits = parseInt(String(formData.id || '').replace(/\D/g, ''), 10);
        const nextIdNum = Number.isNaN(parsedDigits) ? employees.length + 2 : parsedDigits + 1;
        setFormData({
          ...formData,
          id: `${prefix}-${String(nextIdNum).padStart(3, '0')}`,
          full_name: '',
          email: '',
          phone: '+1 (555) 000-0000'
        });
      }
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    }
  };

  const handleUpdateEmployee = async (e) => {
    e.preventDefault();
    if (!editingEmployee) return;
    try {
      const res = await api.updateEmployee(editingEmployee.id, editingEmployee);
      if (res.success) {
        if (onShowToast) onShowToast('Employee updated successfully', 'success');
        setEditingEmployee(null);
        fetchEmployees();
      }
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    }
  };

  const handleDeleteEmployee = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete ${name} (${id})?`)) return;
    try {
      const res = await api.deleteEmployee(id);
      if (res.success) {
        if (onShowToast) onShowToast(`Employee ${name} deleted`, 'info');
        fetchEmployees();
      }
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    }
  };

  const handleExportList = () => {
    const ws = XLSX.utils.json_to_sheet(
      employees.map((e) => ({
        'Employee ID': e.id,
        'Name': e.full_name,
        'Email': e.email,
        'Phone': e.phone,
        'Department': e.department,
        'Designation': e.designation,
        'Joining Date': e.joining_date,
        'Salary Type': e.salary_type,
        'Monthly Salary': e.monthly_salary,
        'Daily Rate': e.daily_rate,
        'OT Rate': e.overtime_rate,
        'Status': e.status
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Employees');
    XLSX.writeFile(wb, 'WorkTrack_Employees_Directory.xlsx');
    if (onShowToast) onShowToast('Exported employee directory to Excel', 'success');
  };

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <span>Employee management</span>
            {activeCompany?.name && (
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                {activeCompany.name}
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            People, roles, and compensation{activeCompany?.name ? ` for ${activeCompany.name}` : ''}.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportList}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#223147] bg-white dark:bg-[#131C2E] hover:bg-slate-50 dark:hover:bg-[#162238] text-slate-700 dark:text-slate-200 shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>Export list</span>
          </button>
          <a
            href="#add-employee-form"
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add employee</span>
          </a>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl shadow-sm overflow-hidden">
        {/* Table Header Controls */}
        <div className="p-5 border-b border-slate-100 dark:border-[#1E2B3E] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              All employees
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/10 text-blue-500 dark:text-blue-400 border border-blue-500/20">
              {employees.length} employees
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search name, ID or email"
                className="w-56 pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-700 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Department Filter */}
            <select
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none"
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

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="All">All statuses</option>
              <option value="Active">Active</option>
              <option value="On leave">On leave</option>
              <option value="Inactive">Inactive</option>
            </select>

            <span className="text-xs text-slate-400 ml-2 hidden xl:inline">
              Monthly {monthlyCount} • Daily wage {dailyCount}
            </span>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-[#1E2B3E] text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-[#0F1626]">
                <th className="py-3 px-6">EMPLOYEE</th>
                <th className="py-3 px-4">DEPARTMENT</th>
                <th className="py-3 px-4">DESIGNATION</th>
                <th className="py-3 px-4">SALARY TYPE</th>
                <th className="py-3 px-4">SALARY</th>
                <th className="py-3 px-4">STATUS</th>
                <th className="py-3 px-6 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E2B3E]">
              {paginatedEmployees.length > 0 ? (
                paginatedEmployees.map((emp) => (
                  <tr
                    key={emp.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-[#162238] transition-colors group"
                  >
                    {/* Employee */}
                    <td className="py-3.5 px-6">
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white block">
                          {emp.full_name}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {emp.id} • {emp.email}
                        </span>
                      </div>
                    </td>

                    {/* Department */}
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      {emp.department}
                    </td>

                    {/* Designation */}
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      {emp.designation}
                    </td>

                    {/* Salary Type */}
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 capitalize">
                      {emp.salary_type}
                    </td>

                    {/* Salary */}
                    <td className="py-3.5 px-4 font-medium text-slate-800 dark:text-slate-200">
                      {emp.salary_type === 'monthly'
                        ? `$${emp.monthly_salary?.toLocaleString()} / mo`
                        : `$${emp.daily_rate} / day`}
                    </td>

                    {/* Status Pill */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          emp.status === 'Active'
                            ? 'bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20'
                            : emp.status === 'On leave'
                            ? 'bg-purple-500/10 text-purple-500 dark:text-purple-400 border border-purple-500/20'
                            : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                        }`}
                      >
                        {emp.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-6 text-right">
                      <div className="flex items-center justify-end gap-2 text-xs">
                        <button
                          onClick={() => setViewingEmployee(emp)}
                          className="text-slate-400 hover:text-blue-500 transition-colors"
                        >
                          View
                        </button>
                        <button
                          onClick={() => setEditingEmployee({ ...emp })}
                          className="text-slate-400 hover:text-blue-500 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteEmployee(emp.id, emp.full_name)}
                          className="text-slate-400 hover:text-rose-500 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-400">
                    No employees matching filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bottom Bar */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-[#1E2B3E] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <div>
            Showing {totalItems > 0 ? startIndex + 1 : 0}-{Math.min(startIndex + pageSize, totalItems)} of {totalItems} employees
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-[#223147] hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              &lsaquo;
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map((pg) => (
              <button
                key={pg}
                onClick={() => setCurrentPage(pg)}
                className={`px-2.5 py-1 rounded border ${
                  currentPage === pg
                    ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                    : 'border-slate-200 dark:border-[#223147] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400'
                }`}
              >
                {pg}
              </button>
            ))}
            {totalPages > 5 && <span className="px-1 text-slate-400">... {totalPages}</span>}
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-2.5 py-1 rounded border border-slate-200 dark:border-[#223147] hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              &rsaquo;
            </button>
          </div>
        </div>
      </div>

      {/* Add A New Employee Form Card - Exactly matches Screen 2 */}
      <div id="add-employee-form" className="bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl p-6 shadow-sm">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-[#1E2B3E]">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Add a new employee
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Create a profile and set their working hours and salary details.
            </p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-500 dark:text-amber-400 border border-amber-500/20">
            New employee • Unsaved
          </span>
        </div>

        <form onSubmit={handleCreateEmployee} className="mt-6 space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Employee ID *
              </label>
              <input
                type="text"
                value={formData.id}
                onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                required
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Full name *
              </label>
              <input
                type="text"
                placeholder="Enter employee name"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                required
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Email address *
              </label>
              <input
                type="email"
                placeholder="name@company.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Phone number
              </label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Department
              </label>
              <select
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
              >
                <option value="Engineering">Engineering</option>
                <option value="Product">Product</option>
                <option value="Design">Design</option>
                <option value="Operations">Operations</option>
                <option value="Finance">Finance</option>
                <option value="Support">Support</option>
                <option value="Human Resources">Human Resources</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Designation
              </label>
              <input
                type="text"
                placeholder="Senior developer"
                value={formData.designation}
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Joining Date
              </label>
              <input
                type="date"
                value={formData.joining_date}
                onChange={(e) => setFormData({ ...formData, joining_date: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Salary type
              </label>
              <select
                value={formData.salary_type}
                onChange={(e) => setFormData({ ...formData, salary_type: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
              >
                <option value="monthly">Monthly salary</option>
                <option value="daily">Daily wage</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                {formData.salary_type === 'monthly' ? 'Monthly salary ($)' : 'Salary per day ($)'}
              </label>
              <input
                type="number"
                value={formData.salary_type === 'monthly' ? formData.monthly_salary : formData.daily_rate}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (formData.salary_type === 'monthly') {
                    setFormData({
                      ...formData,
                      monthly_salary: val,
                      daily_rate: Number((val / 22).toFixed(2))
                    });
                  } else {
                    setFormData({
                      ...formData,
                      daily_rate: val,
                      monthly_salary: val * 22
                    });
                  }
                }}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Assigned shift
              </label>
              <select
                value={formData.assigned_shift_id}
                onChange={(e) => setFormData({ ...formData, assigned_shift_id: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
              >
                {shifts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.start_time} - {s.end_time})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Overtime rate ($/hr)
              </label>
              <input
                type="number"
                value={formData.overtime_rate}
                onChange={(e) => setFormData({ ...formData, overtime_rate: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Standard hours / day
              </label>
              <input
                type="number"
                value={formData.standard_hours}
                onChange={(e) => setFormData({ ...formData, standard_hours: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Paid leaves (year)
              </label>
              <input
                type="number"
                value={formData.allocated_paid_leaves ?? 18}
                onChange={(e) => setFormData({ ...formData, allocated_paid_leaves: Number(e.target.value) })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1.5">
                Employee status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none"
              >
                <option value="Active">Active</option>
                <option value="On leave">On leave</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="pt-3 flex justify-end">
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20 transition-all"
            >
              <Check className="w-4 h-4" />
              <span>Save employee profile</span>
            </button>
          </div>
        </form>
      </div>

      {/* Edit Employee Modal */}
      {editingEmployee && (
        <Modal
          isOpen={!!editingEmployee}
          onClose={() => setEditingEmployee(null)}
          title={`Edit Employee: ${editingEmployee.full_name}`}
          subtitle={`Employee Code: ${editingEmployee.id}`}
        >
          <form onSubmit={handleUpdateEmployee} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 mb-1">Full name *</label>
                <input
                  type="text"
                  value={editingEmployee.full_name}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, full_name: e.target.value })}
                  required
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Email *</label>
                <input
                  type="email"
                  value={editingEmployee.email}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, email: e.target.value })}
                  required
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 mb-1">Phone Number</label>
                <input
                  type="text"
                  value={editingEmployee.phone || ''}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, phone: e.target.value })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Joining Date</label>
                <input
                  type="date"
                  value={editingEmployee.joining_date || ''}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, joining_date: e.target.value })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 mb-1">Department</label>
                <select
                  value={editingEmployee.department}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, department: e.target.value })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="Engineering">Engineering</option>
                  <option value="Product">Product</option>
                  <option value="Design">Design</option>
                  <option value="Operations">Operations</option>
                  <option value="Finance">Finance</option>
                  <option value="Support">Support</option>
                  <option value="Human Resources">Human Resources</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Designation</label>
                <input
                  type="text"
                  value={editingEmployee.designation}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, designation: e.target.value })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-400 mb-1">Assigned Shift</label>
                <select
                  value={editingEmployee.assigned_shift_id}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, assigned_shift_id: e.target.value })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                >
                  {shifts.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.start_time} - {s.end_time})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Status</label>
                <select
                  value={editingEmployee.status}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, status: e.target.value })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="Active">Active</option>
                  <option value="On leave">On leave</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-slate-400 mb-1">Salary Type</label>
                <select
                  value={editingEmployee.salary_type}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, salary_type: e.target.value })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                >
                  <option value="monthly">Monthly salary</option>
                  <option value="daily">Daily wage</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Monthly Salary ($)</label>
                <input
                  type="number"
                  value={editingEmployee.monthly_salary}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, monthly_salary: Number(e.target.value) })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Daily Rate ($)</label>
                <input
                  type="number"
                  value={editingEmployee.daily_rate}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, daily_rate: Number(e.target.value) })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-slate-400 mb-1">Standard Hours / Day</label>
                <input
                  type="number"
                  value={editingEmployee.standard_hours || 8}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, standard_hours: Number(e.target.value) })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Overtime Rate ($/hr)</label>
                <input
                  type="number"
                  value={editingEmployee.overtime_rate || 25}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, overtime_rate: Number(e.target.value) })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Paid Leaves (Year)</label>
                <input
                  type="number"
                  value={editingEmployee.allocated_paid_leaves ?? 18}
                  onChange={(e) => setEditingEmployee({ ...editingEmployee, allocated_paid_leaves: Number(e.target.value) })}
                  className="w-full p-2 bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <button
                type="button"
                onClick={() => setEditingEmployee(null)}
                className="px-4 py-2 border rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
              >
                Update Profile
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Employee Profile Modal */}
      {viewingEmployee && (
        <Modal
          isOpen={!!viewingEmployee}
          onClose={() => setViewingEmployee(null)}
          title={viewingEmployee.full_name}
          subtitle={`${viewingEmployee.id} • ${viewingEmployee.designation}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147]">
              <div>
                <span className="text-slate-400">Department</span>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">{viewingEmployee.department}</p>
              </div>
              <div>
                <span className="text-slate-400">Status</span>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">{viewingEmployee.status}</p>
              </div>
              <div>
                <span className="text-slate-400">Email Address</span>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">{viewingEmployee.email}</p>
              </div>
              <div>
                <span className="text-slate-400">Phone Number</span>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">{viewingEmployee.phone || 'N/A'}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147]">
              <div>
                <span className="text-slate-400">Joining Date</span>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">{viewingEmployee.joining_date || 'N/A'}</p>
              </div>
              <div>
                <span className="text-slate-400">Assigned Shift</span>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">
                  {shifts.find(s => s.id === viewingEmployee.assigned_shift_id)?.name || 'General Shift'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147]">
              <div>
                <span className="text-slate-400">Salary Type</span>
                <p className="font-semibold text-slate-900 dark:text-white mt-1 capitalize">{viewingEmployee.salary_type}</p>
              </div>
              <div>
                <span className="text-slate-400">Rate / Salary</span>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">
                  ${viewingEmployee.salary_type === 'monthly' ? `${viewingEmployee.monthly_salary?.toLocaleString()}/mo` : `${viewingEmployee.daily_rate}/day`}
                </p>
              </div>
              <div>
                <span className="text-slate-400">Daily Rate</span>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">${viewingEmployee.daily_rate}/day</p>
              </div>
              <div>
                <span className="text-slate-400">Overtime Rate</span>
                <p className="font-semibold text-slate-900 dark:text-white mt-1">${viewingEmployee.overtime_rate}/hr</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] flex justify-between items-center">
              <div>
                <span className="text-slate-400">Standard Workday</span>
                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{viewingEmployee.standard_hours || 8} hours per day</p>
              </div>
              <button
                onClick={() => {
                  setViewingEmployee(null);
                  setEditingEmployee({ ...viewingEmployee });
                }}
                className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium"
              >
                Edit this profile
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
