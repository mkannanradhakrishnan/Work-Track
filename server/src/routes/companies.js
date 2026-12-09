import express from 'express';
import { db } from '../db/database.js';

const router = express.Router();

// GET all registered company portals
router.get('/', (req, res) => {
  try {
    const companies = db.getCompanies();
    const allEmployees = db.getEmployees();

    // Attach current employee count to each company
    const enriched = companies.map(comp => {
      let count = 0;
      if (comp.id === 'comp-acme-default' || comp.code === 'ACME' || comp.code === 'ZYRO') {
        count = allEmployees.filter(e => !e.company_id || e.company_id === 'comp-acme-default' || e.company_id === 'ACME' || e.company_id === 'ZYRO').length;
      } else {
        count = allEmployees.filter(e => e.company_id === comp.id).length;
      }
      return {
        ...comp,
        employee_count: count
      };
    });

    res.json({
      success: true,
      data: enriched
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET single company details
router.get('/:id', (req, res) => {
  try {
    const comp = db.getCompanyById(req.params.id);
    if (!comp) {
      return res.status(404).json({ success: false, error: 'Company not found' });
    }
    const allEmployees = db.getEmployees();
    const employees = comp.id === 'comp-acme-default'
      ? allEmployees.filter(e => !e.company_id || e.company_id === 'comp-acme-default')
      : allEmployees.filter(e => e.company_id === comp.id);

    res.json({
      success: true,
      data: {
        ...comp,
        employee_count: employees.length,
        employees: employees.slice(0, 10)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST create new company portal & initial super admin
router.post('/create', (req, res) => {
  try {
    const {
      name,
      code,
      industry,
      currency = 'USD',
      currency_symbol,
      adminName,
      adminEmail,
      adminPhone,
      country = 'USA',
      starterOption = 'clean'
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Company Name is required.' });
    }

    if (!adminEmail || !adminEmail.trim()) {
      return res.status(400).json({ success: false, error: 'Administrator Email is required.' });
    }

    const result = db.createCompanyPortal({
      name: name.trim(),
      code: code ? code.trim() : '',
      industry: industry || 'Technology & Business Services',
      currency,
      currency_symbol,
      adminName: adminName?.trim() || 'Managing Director',
      adminEmail: adminEmail.trim(),
      adminPhone: adminPhone || '',
      country,
      starterOption
    });

    res.status(201).json({
      success: true,
      message: `Company Portal "${result.company.name}" created successfully.`,
      company: result.company,
      admin: result.admin
    });
  } catch (err) {
    console.error('Error creating company portal:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
