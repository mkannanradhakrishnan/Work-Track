import React from 'react';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { Download, Printer, CheckCircle } from 'lucide-react';
import Modal from './Modal';

export default function PayslipModal({ isOpen, onClose, payslipData }) {
  if (!payslipData) return null;

  const { record, employee, company } = payslipData;

  const handleDownloadPDF = () => {
    const doc = new jsPDF();

    // Company Header
    doc.setFontSize(18);
    doc.setTextColor(30, 41, 59);
    doc.text(company?.name || 'Acme Technologies', 14, 20);

    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(company?.address || '125 Park Avenue, New York, NY 10017', 14, 26);
    doc.text(`Email: ${company?.email || 'people@acme.co'} | Tel: ${company?.phone || '+1 (212) 555-0100'}`, 14, 31);

    // Title & Payslip Info
    doc.setDrawColor(226, 232, 240);
    doc.line(14, 36, 196, 36);

    doc.setFontSize(14);
    doc.setTextColor(37, 99, 235);
    doc.text('MONTHLY PAYSLIP', 14, 44);

    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(`Payslip ID: ${record?.payslip_number || 'N/A'}`, 140, 44);
    doc.text(`Pay Period: ${record?.month_year || '2026-10'}`, 140, 50);
    doc.text(`Payment Date: ${record?.payment_date || '31-10-2026'}`, 140, 56);

    // Employee Details Table
    doc.autoTable({
      startY: 62,
      head: [['Employee Information', 'Employment Details']],
      body: [
        [`Name: ${employee?.full_name || record?.employee_name}`, `Employee ID: ${employee?.id || record?.employee_id}`],
        [`Designation: ${employee?.designation || 'Staff'}`, `Department: ${employee?.department || 'General'}`],
        [`Salary Type: ${record?.salary_type?.toUpperCase()}`, `Standard Rate: $${record?.salary_type === 'daily' ? `${record?.per_day_rate}/day` : `${record?.basic_pay}/mo`}`],
        [`Working Days: ${record?.working_days_in_month}`, `Days Present: ${record?.present_days} | Paid Leaves: ${record?.paid_leaves}`]
      ],
      theme: 'grid',
      headStyles: { fillColor: [241, 245, 249], textColor: [30, 41, 59], fontStyle: 'bold' },
      styles: { fontSize: 9, cellPadding: 3 }
    });

    // Earnings & Deductions Breakdown
    const earningsData = [
      ['Basic Salary', `$${Number(record?.basic_pay || 0).toFixed(2)}`],
      [`Overtime (${record?.ot_hours || 0} hrs)`, `$${Number(record?.ot_pay || 0).toFixed(2)}`],
      ['Performance Bonus', `$${Number(record?.bonus || 0).toFixed(2)}`],
      ['Gross Earnings', `$${Number((record?.basic_pay || 0) + (record?.ot_pay || 0) + (record?.bonus || 0)).toFixed(2)}`]
    ];

    const deductionsData = [
      ['Unpaid Leave Deductions', `$${Number(record?.deductions || 0).toFixed(2)}`],
      ['Taxes & Withholdings', '$0.00'],
      ['Total Deductions', `$${Number(record?.deductions || 0).toFixed(2)}`]
    ];

    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 8,
      head: [['Earnings Item', 'Amount', 'Deductions Item', 'Amount']],
      body: [
        [earningsData[0][0], earningsData[0][1], deductionsData[0][0], deductionsData[0][1]],
        [earningsData[1][0], earningsData[1][1], deductionsData[1][0], deductionsData[1][1]],
        [earningsData[2][0], earningsData[2][1], deductionsData[2][0], deductionsData[2][1]],
        [earningsData[3][0], earningsData[3][1], '', '']
      ],
      theme: 'striped',
      headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255] },
      styles: { fontSize: 9, cellPadding: 3 }
    });

    // Net Payable Box
    const finalY = doc.lastAutoTable.finalY + 12;
    doc.setFillColor(238, 242, 255);
    doc.rect(14, finalY, 182, 16, 'F');
    doc.setFontSize(12);
    doc.setTextColor(30, 58, 138);
    doc.text('NET SALARY PAYABLE:', 20, finalY + 10);
    doc.setFontSize(14);
    doc.setTextColor(37, 99, 235);
    doc.text(`$${Number(record?.net_salary || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`, 150, finalY + 10);

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('This is a system generated payslip created by WorkTrack and does not require a physical signature.', 14, finalY + 28);

    doc.save(`Payslip_${record?.employee_id}_${record?.month_year}.pdf`);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Employee Payslip"
      subtitle={`${employee?.full_name || record?.employee_name} (${record?.employee_id}) — ${record?.month_year}`}
      maxWidth="max-w-3xl"
    >
      <div id="printable-payslip" className="bg-slate-50 dark:bg-[#0E1626] p-6 rounded-xl border border-slate-200 dark:border-[#223147] text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-slate-200 dark:border-slate-800 gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                W
              </div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                {company?.name || 'Acme Technologies'}
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {company?.address || '125 Park Avenue, New York, NY 10017'}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20">
              <CheckCircle className="w-3.5 h-3.5" />
              {record?.status || 'Processed'}
            </span>
            <p className="text-xs text-slate-400 mt-1 font-mono">{record?.payslip_number}</p>
          </div>
        </div>

        {/* Employee Summary Details */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-b border-slate-200 dark:border-slate-800 text-xs">
          <div>
            <span className="text-slate-400">Employee Name:</span>
            <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{employee?.full_name || record?.employee_name}</p>
          </div>
          <div>
            <span className="text-slate-400">Department:</span>
            <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{employee?.department || 'Engineering'}</p>
          </div>
          <div>
            <span className="text-slate-400">Salary Type:</span>
            <p className="font-semibold text-slate-900 dark:text-white mt-0.5 capitalize">{record?.salary_type} wage</p>
          </div>
          <div>
            <span className="text-slate-400">Working / Present:</span>
            <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{record?.present_days} / {record?.working_days_in_month} days</p>
          </div>
        </div>

        {/* Calculations Tables */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-6 text-xs">
          {/* Earnings */}
          <div className="p-4 rounded-xl bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-[#223147]">
            <h4 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-3 text-[11px] text-blue-500">
              Earnings Breakdown
            </h4>
            <div className="space-y-2">
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Basic Salary</span>
                <span className="font-medium">${Number(record?.basic_pay || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Overtime ({record?.ot_hours || 0} hrs)</span>
                <span className="font-medium text-emerald-500">+${Number(record?.ot_pay || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Bonus & Incentives</span>
                <span className="font-medium text-emerald-500">+${Number(record?.bonus || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between pt-2 font-bold text-slate-900 dark:text-white">
                <span>Total Gross Pay</span>
                <span>${Number((record?.basic_pay || 0) + (record?.ot_pay || 0) + (record?.bonus || 0)).toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Deductions */}
          <div className="p-4 rounded-xl bg-white dark:bg-[#131C2E] border border-slate-200 dark:border-[#223147]">
            <h4 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-3 text-[11px] text-rose-500">
              Deductions & Adjustments
            </h4>
            <div className="space-y-2">
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Unpaid Absences ({record?.unpaid_leaves || 0} days)</span>
                <span className="font-medium text-rose-500">-${Number(record?.deductions || 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Taxes & Contributions</span>
                <span className="font-medium text-slate-400">$0.00</span>
              </div>
              <div className="flex justify-between pt-5 font-bold text-rose-500">
                <span>Total Deductions</span>
                <span>-${Number(record?.deductions || 0).toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Net Salary Highlight */}
        <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider">
              Net Amount Paid
            </span>
            <p className="text-xs text-slate-400">Transferred on {record?.payment_date || '31 Oct 2026'}</p>
          </div>
          <div className="text-2xl font-bold text-blue-500 dark:text-blue-400">
            ${Number(record?.net_salary || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end gap-3 mt-6">
        <button
          onClick={handlePrint}
          className="flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
        >
          <Printer className="w-4 h-4" />
          Print
        </button>
        <button
          onClick={handleDownloadPDF}
          className="flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20 transition-colors"
        >
          <Download className="w-4 h-4" />
          Download PDF
        </button>
      </div>
    </Modal>
  );
}
