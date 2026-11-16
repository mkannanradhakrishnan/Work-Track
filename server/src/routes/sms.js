import express from 'express';
import { db } from '../db/database.js';
import { sendSmsNotification, triggerAbsentSms, triggerShiftPunchReminder } from '../services/smsService.js';

const router = express.Router();

// GET SMS history logs
router.get('/logs', (req, res) => {
  try {
    const { status, search } = req.query;
    const logs = db.getSmsLogs();
    const employees = db.getEmployees();

    let list = logs.map(l => {
      const emp = employees.find(e => e.id === l.employee_id);
      return {
        ...l,
        employee_name: emp?.full_name || 'Manual Recipient',
        department: emp?.department || 'N/A'
      };
    });

    if (status && status !== 'All') {
      list = list.filter(l => l.status.toLowerCase() === status.toLowerCase());
    }

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(l =>
        l.employee_name.toLowerCase().includes(q) ||
        l.phone.includes(q) ||
        l.message_body.toLowerCase().includes(q)
      );
    }

    const sentCount = logs.filter(l => l.status === 'Sent').length;
    const failedCount = logs.filter(l => l.status === 'Failed').length;
    const pendingCount = logs.filter(l => l.status === 'Pending').length;

    res.json({
      success: true,
      data: list,
      stats: {
        total: logs.length,
        sent: sentCount,
        failed: failedCount,
        pending: pendingCount
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST send manual SMS
router.post('/send-manual', async (req, res) => {
  try {
    const { employeeId, phone, messageBody } = req.body;
    if (!messageBody) {
      return res.status(400).json({ success: false, error: 'Message body cannot be empty.' });
    }

    const result = await sendSmsNotification({
      employeeId,
      phone,
      messageBody,
      messageType: 'manual',
      dateFor: new Date().toISOString().split('T')[0]
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST test absence SMS trigger
router.post('/test-absence-trigger', async (req, res) => {
  try {
    const { employeeId, dateFor, shiftName } = req.body;
    if (!employeeId) return res.status(400).json({ success: false, error: 'Employee ID is required' });

    const targetDate = dateFor || new Date().toISOString().split('T')[0];
    const result = await triggerAbsentSms(employeeId, targetDate, shiftName);

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST test shift punch reminder SMS trigger
router.post('/test-shift-reminder', async (req, res) => {
  try {
    const { employeeId, shiftId, reminderType, dateFor } = req.body;
    if (!employeeId) return res.status(400).json({ success: false, error: 'Employee ID is required' });

    const targetDate = dateFor || new Date().toISOString().split('T')[0];
    const result = await triggerShiftPunchReminder({
      employeeId,
      shiftId,
      reminderType: reminderType || 'check_in',
      dateFor: targetDate
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
