import express from 'express';
import { db } from '../db/database.js';

const router = express.Router();

// GET all employees with filtering & pagination
router.get('/', (req, res) => {
  try {
    let list = db.getEmployees();
    const { search, department, status, salaryType, page = 1, limit = 1000 } = req.query;
    const company_id = req.query.company_id || req.headers['x-company-id'];

    if (company_id) {
      if (company_id === 'comp-acme-default' || company_id === 'ACME' || company_id === 'ZYRO') {
        list = list.filter(e => !e.company_id || e.company_id === 'comp-acme-default' || e.company_id === 'ACME' || e.company_id === 'ZYRO');
      } else {
        list = list.filter(e => e.company_id === company_id);
      }
    }

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(e =>
        e.full_name.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.department.toLowerCase().includes(q)
      );
    }

    if (department && department !== 'All' && department !== 'All departments') {
      list = list.filter(e => e.department.toLowerCase() === department.toLowerCase());
    }

    if (status && status !== 'All' && status !== 'All statuses') {
      list = list.filter(e => e.status.toLowerCase() === status.toLowerCase());
    }

    if (salaryType && salaryType !== 'All') {
      list = list.filter(e => e.salary_type === salaryType);
    }

    const total = list.length;
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const startIndex = (pageNum - 1) * limitNum;
    const paginated = list.slice(startIndex, startIndex + limitNum);

    const monthlyCount = list.filter(e => e.salary_type === 'monthly').length;
    const dailyCount = list.filter(e => e.salary_type === 'daily').length;

    res.json({
      success: true,
      data: paginated,
      total,
      monthlyCount,
      dailyCount,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET single employee
router.get('/:id', (req, res) => {
  try {
    const employee = db.getEmployeeById(req.params.id);
    if (!employee) return res.status(404).json({ success: false, error: 'Employee not found' });
    res.json({ success: true, data: employee });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST create employee
router.post('/', (req, res) => {
  try {
    const {
      id,
      company_id: bodyCompanyId,
      full_name,
      email,
      phone,
      department,
      designation,
      joining_date,
      salary_type = 'monthly',
      monthly_salary = 0,
      daily_rate = 0,
      standard_hours = 8,
      overtime_rate = 0,
      assigned_shift_id = 'shift-2',
      allocated_paid_leaves = 18,
      status = 'Active'
    } = req.body || {};

    const cleanName = String(full_name || '').trim();
    const cleanEmail = String(email || '').trim();
    const resolvedCompanyId = String(bodyCompanyId || req.headers['x-company-id'] || '').trim();

    if (!cleanName || !cleanEmail) {
      return res.status(400).json({ success: false, error: 'Full name and email are required.' });
    }

    // Auto-generate employee ID if not provided, prefixed by company code if available
    let prefix = 'WT';
    if (resolvedCompanyId && resolvedCompanyId !== 'comp-acme-default') {
      const comp = db.getCompanyById(resolvedCompanyId);
      if (comp?.code) prefix = comp.code;
    }
    const cleanId = String(id || '').trim();
    const newId = cleanId || `${prefix}-${String(db.getEmployees().filter(e => !e.company_id || e.company_id === resolvedCompanyId).length + 1).padStart(3, '0')}`;

    // Prevent duplicate ID or email
    const existing = db.getEmployees().find(
      e => e.id?.toLowerCase() === newId.toLowerCase() || e.email?.toLowerCase() === cleanEmail.toLowerCase()
    );
    if (existing) {
      return res.status(400).json({ success: false, error: 'Employee ID or email already exists.' });
    }

    const numericMonthly = Number(monthly_salary) || 0;
    const calculatedDailyRate = salary_type === 'daily'
      ? Number(daily_rate) || 0
      : Number((numericMonthly / 22).toFixed(2));

    const calculatedOtRate = overtime_rate
      ? Number(overtime_rate) || 0
      : Number(((calculatedDailyRate / 8) * 1.5).toFixed(2));

    const employee = {
      id: newId,
      company_id: resolvedCompanyId,
      full_name: cleanName,
      email: cleanEmail,
      phone: phone || '',
      department: department || 'Engineering',
      designation: designation || 'Staff',
      joining_date: joining_date || new Date().toISOString().split('T')[0],
      salary_type,
      monthly_salary: numericMonthly,
      daily_rate: calculatedDailyRate,
      standard_hours: Number(standard_hours) || 8,
      overtime_rate: calculatedOtRate,
      assigned_shift_id: assigned_shift_id || 'shift-2',
      allocated_paid_leaves:
        allocated_paid_leaves === '' || allocated_paid_leaves === null || allocated_paid_leaves === undefined
          ? 18
          : Number.isFinite(Number(allocated_paid_leaves))
            ? Number(allocated_paid_leaves)
            : 18,
      status: status || 'Active'
    };

    db.saveEmployee(employee);
    db.addActivity(`New employee added: ${cleanName}`, `${newId} joined as ${employee.designation} in ${employee.department}`, 'employee');

    res.status(201).json({ success: true, data: employee });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT update employee
router.put('/:id', (req, res) => {
  try {
    const existing = db.getEmployeeById(req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Employee not found' });

    const body = req.body || {};
    const updated = {
      ...existing,
      ...body,
      id: existing.id, // protect ID
      monthly_salary: body.monthly_salary !== undefined ? (Number(body.monthly_salary) || 0) : existing.monthly_salary,
      daily_rate: body.daily_rate !== undefined ? (Number(body.daily_rate) || 0) : existing.daily_rate,
      standard_hours: body.standard_hours !== undefined ? (Number(body.standard_hours) || 8) : existing.standard_hours,
      overtime_rate: body.overtime_rate !== undefined ? (Number(body.overtime_rate) || 0) : existing.overtime_rate,
      allocated_paid_leaves:
        body.allocated_paid_leaves === '' || body.allocated_paid_leaves === null || body.allocated_paid_leaves === undefined
          ? existing.allocated_paid_leaves
          : Number.isFinite(Number(body.allocated_paid_leaves))
            ? Number(body.allocated_paid_leaves)
            : existing.allocated_paid_leaves
    };

    if (body.monthly_salary !== undefined && updated.salary_type === 'monthly') {
      updated.daily_rate = Number((updated.monthly_salary / 22).toFixed(2));
    }

    db.saveEmployee(updated);
    db.addActivity(`Employee updated: ${updated.full_name}`, `Profile details modified for ${updated.id}`, 'employee');

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// DELETE employee
router.delete('/:id', (req, res) => {
  try {
    const emp = db.getEmployeeById(req.params.id);
    if (!emp) return res.status(404).json({ success: false, error: 'Employee not found' });

    db.deleteEmployee(req.params.id);
    db.addActivity(`Employee removed: ${emp.full_name}`, `${emp.id} deleted from system`, 'employee');

    res.json({ success: true, message: 'Employee deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
