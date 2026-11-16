import React, { useState, useEffect } from 'react';
import {
  Download,
  Plus,
  Search,
  ChevronDown,
  FileText,
  DollarSign,
  CheckCircle,
  CreditCard,
  ArrowRight
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { api } from '../services/api';
import StatCard from '../components/StatCard';
import PayslipModal from '../components/PayslipModal';

export default function Payroll({ onShowToast }) {
  const [payrollList, setPayrollList] = useState([]);
  const [stats, setStats] = useState({
    netPayroll: 284580.0,
    employeesPaid: 128,
    monthlyCount: 112,
    dailyCount: 16,
    overtimePayment: 5400.0,
    overtimeHours: 225,
    status: 'Processed',
    paymentDate: '31 October 2026'
  });
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedMonth, setSelectedMonth] = useState('2026-10');
  const [salaryTypeFilter, setSalaryTypeFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Selected Payslip for Modal
  const [activePayslip, setActivePayslip] = useState(null);

  useEffect(() => {
    fetchPayroll();
  }, [selectedMonth, salaryTypeFilter]);

  const fetchPayroll = async () => {
    try {
      setLoading(true);
      const res = await api.getPayroll({
        month: selectedMonth,
        salaryType: salaryTypeFilter
      });
      if (res.success) {
        setPayrollList(res.data);
        if (res.stats) setStats(res.stats);
      }
    } catch (err) {
      console.error(err);
      if (onShowToast) onShowToast('Failed to load payroll records', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePayroll = async () => {
    try {
      if (onShowToast) onShowToast(`Calculating payroll engine for ${selectedMonth}...`, 'info');
      const res = await api.generatePayroll({
        month: selectedMonth,
        workingDays: 22
      });
      if (res.success) {
        if (onShowToast) onShowToast(res.message || 'Payroll generated successfully!', 'success');
        fetchPayroll();
      }
    } catch (err) {
      if (onShowToast) onShowToast(err.message, 'error');
    }
  };

  const handleOpenPayslip = async (record) => {
    try {
      const res = await api.getPayslip(record.id);
      if (res.success) {
        setActivePayslip(res.data);
      }
    } catch (err) {
      // Fallback with record
      setActivePayslip({
        record,
        employee: {
          id: record.employee_id,
          full_name: record.employee_name,
          department: record.department,
          designation: 'Staff',
          email: record.email
        },
        company: {
          name: 'Acme Technologies',
          email: 'people@acme.co',
          phone: '+1 (212) 555-0100',
          address: '125 Park Avenue, New York, NY 10017'
        }
      });
    }
  };

  const handleExportAll = () => {
    const ws = XLSX.utils.json_to_sheet(
      payrollList.map((p) => ({
        'Payslip #': p.payslip_number,
        'Employee ID': p.employee_code,
        'Name': p.employee_name,
        'Salary Type': p.salary_type,
        'Basic Pay': p.basic_pay,
        'Per Day': p.per_day_rate,
        'Present Days': p.present_days,
        'Paid Leaves': p.paid_leaves,
        'Unpaid Leaves': p.unpaid_leaves,
        'OT Hours': p.ot_hours,
        'OT Pay': p.ot_pay,
        'Bonus': p.bonus,
        'Deductions': p.deductions,
        'Net Salary': p.net_salary
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Payroll');
    XLSX.writeFile(wb, `WorkTrack_Payroll_${selectedMonth}.xlsx`);
    if (onShowToast) onShowToast('Exported payroll spreadsheet', 'success');
  };

  const filteredList = payrollList.filter((p) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      p.employee_name?.toLowerCase().includes(q) ||
      p.employee_code?.toLowerCase().includes(q) ||
      p.department?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Payroll management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            From working hours to payday, without the guesswork.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#223147] bg-white dark:bg-[#131C2E] text-slate-700 dark:text-slate-200 shadow-sm"
          >
            <option value="2026-10">October 2026</option>
            <option value="2026-11">November 2026</option>
            <option value="2026-09">September 2026</option>
          </select>

          <button
            onClick={handleGeneratePayroll}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Generate payroll</span>
          </button>
        </div>
      </div>

      {/* 4 Stat Cards Row - Exactly matches Screen 5 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Net payroll"
          value={`$${Number(stats.netPayroll || 284580).toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          subtext="+2.9% from September"
          trendType="neutral"
          dotColor="bg-blue-400"
        />
        <StatCard
          title="Employees paid"
          value={stats.employeesPaid || 128}
          subtext={`${stats.monthlyCount || 112} monthly • ${stats.dailyCount || 16} daily wage`}
          trendType="positive"
          dotColor="bg-emerald-400"
        />
        <StatCard
          title="Overtime payment"
          value={`$${Number(stats.overtimePayment || 5400).toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          subtext={`${stats.overtimeHours || 225} approved overtime hours`}
          trendType="neutral"
          dotColor="bg-cyan-400"
        />
        <StatCard
          title="Payroll status"
          value={stats.status || 'Processed'}
          subtext={`Paid on ${stats.paymentDate || '31 October 2026'}`}
          trendType="purple"
          dotColor="bg-purple-400"
        />
      </div>

      {/* Table Card */}
      <div className="bg-white dark:bg-[#131C2E] border border-slate-200/80 dark:border-[#223147] rounded-xl shadow-sm overflow-hidden">
        {/* Table Filter Header */}
        <div className="p-5 border-b border-slate-100 dark:border-[#1E2B3E] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white capitalize">
              {selectedMonth === '2026-10' ? 'October' : 'November'} payroll
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20">
              Processed
            </span>
          </div>

          <div className="flex items-center gap-3">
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

            <select
              value={salaryTypeFilter}
              onChange={(e) => setSalaryTypeFilter(e.target.value)}
              className="px-3 py-1.5 text-xs bg-slate-50 dark:bg-[#0E1626] border border-slate-200 dark:border-[#223147] rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="All">Salary type</option>
              <option value="monthly">Monthly</option>
              <option value="daily">Daily wage</option>
            </select>

            <button
              onClick={handleExportAll}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs border border-slate-200 dark:border-[#223147] rounded-lg hover:bg-slate-50 dark:hover:bg-[#162238] text-slate-700 dark:text-slate-300"
            >
              <Download className="w-3 h-3 text-slate-400" />
              <span>All payslips</span>
            </button>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-[#1E2B3E] text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-[#0F1626]">
                <th className="py-3 px-6">EMPLOYEE</th>
                <th className="py-3 px-4">BASIC PAY</th>
                <th className="py-3 px-4">PER DAY</th>
                <th className="py-3 px-4">PRESENT</th>
                <th className="py-3 px-4">PAID / UNPAID</th>
                <th className="py-3 px-4">OT HRS</th>
                <th className="py-3 px-4">OT PAY</th>
                <th className="py-3 px-4">BONUS</th>
                <th className="py-3 px-4">DEDUCT.</th>
                <th className="py-3 px-4">NET SALARY</th>
                <th className="py-3 px-6 text-right">PAYSLIP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-[#1E2B3E]">
              {filteredList.slice(0, 10).map((p) => (
                <tr
                  key={p.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-[#162238] transition-colors"
                >
                  {/* Employee */}
                  <td className="py-3.5 px-6">
                    <span className="font-semibold text-slate-900 dark:text-white block">
                      {p.employee_name}
                    </span>
                    <span className="text-[11px] text-slate-400 capitalize">
                      {p.salary_type} • {p.employee_code}
                    </span>
                  </td>

                  {/* Basic Pay */}
                  <td className="py-3.5 px-4 text-slate-800 dark:text-slate-200">
                    ${Number(p.basic_pay).toFixed(2)}
                  </td>

                  {/* Per Day */}
                  <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                    ${Number(p.per_day_rate).toFixed(2)}
                  </td>

                  {/* Present Days */}
                  <td className="py-3.5 px-4 text-slate-800 dark:text-slate-200 font-medium">
                    {p.present_days}
                  </td>

                  {/* Paid / Unpaid Leaves */}
                  <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                    {p.paid_leaves} / {p.unpaid_leaves}
                  </td>

                  {/* OT Hours */}
                  <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">
                    {p.ot_hours.toFixed(1)}
                  </td>

                  {/* OT Pay */}
                  <td className="py-3.5 px-4 text-slate-800 dark:text-slate-200">
                    ${Number(p.ot_pay).toFixed(2)}
                  </td>

                  {/* Bonus */}
                  <td className="py-3.5 px-4 text-emerald-500">
                    ${Number(p.bonus).toFixed(2)}
                  </td>

                  {/* Deductions */}
                  <td className="py-3.5 px-4 text-rose-500">
                    ${Number(p.deductions).toFixed(2)}
                  </td>

                  {/* Net Salary */}
                  <td className="py-3.5 px-4 font-bold text-blue-500 dark:text-blue-400 text-sm">
                    ${Number(p.net_salary).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </td>

                  {/* Payslip Action */}
                  <td className="py-3.5 px-6 text-right">
                    <button
                      onClick={() => handleOpenPayslip(p)}
                      className="text-slate-400 hover:text-blue-500 font-medium flex items-center justify-end gap-1 ml-auto"
                    >
                      <span>PDF</span>
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer info matching screenshot */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-[#1E2B3E] text-xs text-slate-400">
          Showing 1-{Math.min(10, filteredList.length)} of {filteredList.length} employees • 22 working days in {selectedMonth === '2026-10' ? 'October' : 'November'}
        </div>
      </div>

      {/* Bottom Summary Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl border bg-white dark:bg-[#131C2E] border-slate-200/80 dark:border-[#223147]">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Payroll breakdown</h3>
          <p className="text-xs text-slate-400 mt-0.5">October 2026 • All employees</p>
          <div className="space-y-2 mt-4 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-[#1E2B3E]">
              <span className="text-slate-400">Base Salaries</span>
              <span className="font-semibold text-slate-900 dark:text-white">$278,200.00</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-[#1E2B3E]">
              <span className="text-slate-400">Overtime Disbursements</span>
              <span className="font-semibold text-emerald-400">+$5,400.00</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-[#1E2B3E]">
              <span className="text-slate-400">Discretionary Bonuses</span>
              <span className="font-semibold text-emerald-400">+$3,850.00</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-100 dark:border-[#1E2B3E]">
              <span className="text-slate-400">Unexcused Deductions</span>
              <span className="font-semibold text-rose-400">-$2,870.00</span>
            </div>
          </div>
        </div>

        <div className="p-6 rounded-xl border bg-white dark:bg-[#131C2E] border-slate-200/80 dark:border-[#223147] flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Salary history</h3>
            <p className="text-xs text-slate-400 mt-0.5">Audit log of payments made across previous quarters</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
              Automated reconciliation verified against all attendance records, shift schedules, and approved overtime slips.
            </p>
          </div>
          <div className="pt-4 flex justify-between items-center text-xs">
            <span className="text-slate-400">100% On-time payout track record</span>
            <button
              onClick={() => handleExportAll()}
              className="text-blue-500 hover:text-blue-400 font-semibold flex items-center gap-1"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Payslip Modal */}
      {activePayslip && (
        <PayslipModal
          isOpen={!!activePayslip}
          onClose={() => setActivePayslip(null)}
          payslipData={activePayslip}
        />
      )}
    </div>
  );
}
