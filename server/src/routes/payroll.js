import express from 'express';
import { db } from '../db/database.js';
import { generateMonthlyPayroll } from '../services/payrollEngine.js';

const router = express.Router();

// GET payroll records
router.get('/', (req, res) => {
  try {
    const { month = '2026-10', salaryType, search } = req.query;

    const allPayroll = db.getPayroll();
    const employees = db.getEmployees();

    let list = allPayroll
      .filter(p => p.month_year === month)
      .map(p => {
        const emp = employees.find(e => e.id === p.employee_id);
        return {
          ...p,
          employee_name: emp?.full_name || 'Unknown',
          employee_code: emp?.id || '',
          department: emp?.department || '',
          email: emp?.email || '',
          phone: emp?.phone || ''
        };
      });

    // Only return generated records if there are employees and payroll wasn't run yet
    if (list.length === 0 && month === '2026-10' && employees.length > 0) {
      const generated = generateMonthlyPayroll('2026-10');
      list = generated.map(p => {
        const emp = employees.find(e => e.id === p.employee_id);
        return {
          ...p,
          employee_name: emp?.full_name || 'Unknown',
          employee_code: emp?.id || '',
          department: emp?.department || '',
          email: emp?.email || '',
          phone: emp?.phone || ''
        };
      });
    }

    if (salaryType && salaryType !== 'All' && salaryType !== 'Salary type') {
      list = list.filter(item => item.salary_type.toLowerCase() === salaryType.toLowerCase());
    }

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(item =>
        item.employee_name.toLowerCase().includes(q) ||
        item.employee_code.toLowerCase().includes(q) ||
        item.department.toLowerCase().includes(q)
      );
    }

    const netPayrollTotal = list.reduce((sum, item) => sum + item.net_salary, 0);
    const otPaymentTotal = list.reduce((sum, item) => sum + (item.ot_pay || 0), 0);
    const otHoursTotal = list.reduce((sum, item) => sum + (item.ot_hours || 0), 0);
    const monthlyEmployeesCount = list.filter(item => item.salary_type === 'monthly').length;
    const dailyEmployeesCount = list.filter(item => item.salary_type === 'daily').length;

    res.json({
      success: true,
      data: list,
      stats: {
        netPayroll: netPayrollTotal,
        employeesPaid: list.length,
        monthlyCount: monthlyEmployeesCount,
        dailyCount: dailyEmployeesCount,
        overtimePayment: otPaymentTotal,
        overtimeHours: otHoursTotal,
        status: list.length > 0 ? 'Processed' : 'Not Generated',
        paymentDate: list.length > 0 ? `31 ${month === '2026-10' ? 'October' : 'November'} 2026` : '—'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST generate payroll for a month
router.post('/generate', (req, res) => {
  try {
    const { month = '2026-11', workingDays = 22 } = req.body;
    const generated = generateMonthlyPayroll(month, { workingDays });

    res.json({
      success: true,
      message: `Successfully generated payroll for ${generated.length} employees.`,
      count: generated.length,
      data: generated
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET single payslip
router.get('/:id/payslip', (req, res) => {
  try {
    const allPayroll = db.getPayroll();
    const record = allPayroll.find(p => p.id === req.params.id || p.payslip_number === req.params.id);
    if (!record) return res.status(404).json({ success: false, error: 'Payslip record not found' });

    const employee = db.getEmployeeById(record.employee_id);
    const settings = db.getSettings();

    res.json({
      success: true,
      data: {
        record,
        employee,
        company: {
          name: settings.company_name,
          email: settings.company_email,
          phone: settings.phone_number,
          address: settings.company_address
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
