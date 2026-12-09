import express from 'express';
import { db, getDatabaseStatus, syncFromMySql } from '../db/database.js';

const router = express.Router();

// GET external MySQL connection & sync status
router.get('/database-status', (req, res) => {
  try {
    res.json({ success: true, database: getDatabaseStatus() });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST re-hydrate portal data from external MySQL database
router.post('/sync-mysql', async (req, res) => {
  try {
    await syncFromMySql();
    res.json({
      success: true,
      database: getDatabaseStatus(),
      message: getDatabaseStatus().mysqlConnected
        ? 'Portal data synchronized with external MySQL database.'
        : 'MySQL is currently unreachable; using local fallback storage.'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET all settings
router.get('/', (req, res) => {
  try {
    const settings = db.getSettings();
    res.json({ success: true, data: settings });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUT update settings
router.put('/', (req, res) => {
  try {
    const updated = db.updateSettings(req.body);
    db.addActivity('Settings updated', 'Company rules and system configurations saved', 'settings');
    res.json({ success: true, data: updated, message: 'Settings saved successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
