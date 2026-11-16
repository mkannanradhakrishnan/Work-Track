import express from 'express';
import { db } from '../db/database.js';

const router = express.Router();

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
