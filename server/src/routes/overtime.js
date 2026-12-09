import express from 'express';
import { db } from '../db/database.js';

const router = express.Router();

// GET all overtime requests
router.get('/', (req, res) => {
  try {
    const { status, department, search, month = '2026-11' } = req.query;

    const allOt = db.getOvertime();
    const employees = db.getEmployees();

    let list = allOt.map(ot => {
      const emp = employees.find(e => e.id === ot.employee_id);
      return {
        ...ot,
        employee_name: emp?.full_name || 'Unknown',
        employee_code: emp?.id || '',
        department: emp?.department || '',
        email: emp?.email || ''
      };
    });

    if (month && month !== 'All') {
      list = list.filter(item => item.date.startsWith(month));
    }

    if (status && status !== 'All requests' && status !== 'all') {
      list = list.filter(item => item.status.toLowerCase() === status.toLowerCase());
    }

    if (department && department !== 'All' && department !== 'All departments') {
      list = list.filter(item => item.department.toLowerCase() === department.toLowerCase());
    }

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(item =>
        item.employee_name.toLowerCase().includes(q) ||
        item.employee_code.toLowerCase().includes(q)
      );
    }

    // Calculate stat cards matching Screen 4
    const totalOtHours = allOt.reduce((acc, curr) => acc + (Number(curr.ot_hours) || 0), 0);
    const approvedOtHours = allOt
      .filter(o => o.status === 'Approved')
      .reduce((acc, curr) => acc + (Number(curr.ot_hours) || 0), 0);
    const pendingOtHours = allOt
      .filter(o => o.status === 'Pending')
      .reduce((acc, curr) => acc + (Number(curr.ot_hours) || 0), 0);

    const totalPayment = allOt.reduce((acc, curr) => acc + (Number(curr.payment) || 0), 0);
    const pendingPayment = allOt
      .filter(o => o.status === 'Pending')
      .reduce((acc, curr) => acc + (Number(curr.payment) || 0), 0);

    const pendingCount = allOt.filter(o => o.status === 'Pending').length;

    res.json({
      success: true,
      data: list,
      stats: {
        totalHours: Number(totalOtHours.toFixed(1)),
        approvedHours: Number(approvedOtHours.toFixed(1)),
        pendingHours: Number(pendingOtHours.toFixed(1)),
        pendingCount,
        totalPayment: Number(totalPayment.toFixed(2)),
        pendingPayment: Number(pendingPayment.toFixed(2)),
        employeeCount: new Set(allOt.map(o => o.employee_id)).size
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT update status (Approve / Reject)
router.put('/:id/status', (req, res) => {
  try {
    const { status, approved_by = 'Alex Morgan', notes } = req.body;
    if (!['Approved', 'Rejected', 'Pending'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Invalid status' });
    }

    const allOt = db.getOvertime();
    const existing = allOt.find(o => o.id === req.params.id);
    if (!existing) return res.status(404).json({ success: false, error: 'Overtime record not found' });

    existing.status = status;
    existing.approved_by = status === 'Approved' ? approved_by : (status === 'Rejected' ? approved_by : null);
    if (notes) existing.notes = notes;

    db.saveOvertime(existing);

    const emp = db.getEmployeeById(existing.employee_id);
    db.addActivity(
      `Overtime ${status.toLowerCase()} for ${emp?.full_name || existing.employee_id}`,
      `${existing.ot_hours} hours on ${existing.date} ($${existing.payment})`,
      'overtime'
    );

    res.json({ success: true, data: existing });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
