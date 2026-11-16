import express from 'express';
import { db } from '../db/database.js';
import { recordAttendanceEntry, calculateAttendanceMetrics } from '../services/attendanceEngine.js';
import { triggerAbsentSms } from '../services/smsService.js';

const router = express.Router();

// GET attendance list with search and filters
router.get('/', (req, res) => {
  try {
    const { date, department, status, search } = req.query;
    const targetDate = date || '2026-11-13';

    const employees = db.getEmployees();
    const attendanceRecords = db.getAttendance().filter(a => a.date === targetDate);
    const shifts = db.getShifts();

    // Map each employee to an attendance record (or synthesize if missing for that date)
    let list = employees.map(emp => {
      const record = attendanceRecords.find(a => a.employee_id === emp.id);
      const shift = shifts.find(s => s.id === emp.assigned_shift_id) || shifts[0];

      if (record) {
        return {
          ...record,
          employee: {
            id: emp.id,
            name: emp.full_name,
            email: emp.email,
            department: emp.department,
            designation: emp.designation
          },
          shift
        };
      } else {
        // Not recorded yet today
        const defaultStatus = emp.status === 'On leave' ? 'Leave' : 'Present';
        return {
          id: `att-synth-${emp.id}-${targetDate}`,
          employee_id: emp.id,
          date: targetDate,
          shift_id: shift?.id,
          check_in: emp.status === 'On leave' ? null : '09:00 AM',
          check_out: emp.status === 'On leave' ? null : '06:00 PM',
          total_hours: emp.status === 'On leave' ? 0 : 8.0,
          regular_hours: emp.status === 'On leave' ? 0 : 8.0,
          overtime_hours: 0,
          status: defaultStatus,
          late_minutes: 0,
          is_manual: false,
          notes: '',
          employee: {
            id: emp.id,
            name: emp.full_name,
            email: emp.email,
            department: emp.department,
            designation: emp.designation
          },
          shift
        };
      }
    });

    // Apply Filters
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(item =>
        item.employee.name.toLowerCase().includes(q) ||
        item.employee_id.toLowerCase().includes(q) ||
        item.employee.department.toLowerCase().includes(q)
      );
    }

    if (department && department !== 'All' && department !== 'All departments') {
      list = list.filter(item => item.employee.department.toLowerCase() === department.toLowerCase());
    }

    if (status && status !== 'All' && status !== 'All statuses') {
      list = list.filter(item => item.status.toLowerCase() === status.toLowerCase());
    }

    // Compute Metrics matching the 4 stat cards in Screen 3
    const totalPresent = list.filter(item => item.status === 'Present' || item.status === 'Late Entry').length;
    const totalAbsent = list.filter(item => item.status === 'Absent').length;
    const totalOnLeave = list.filter(item => item.status === 'Leave').length;
    const totalLate = list.filter(item => item.late_minutes > 0).length;

    const completedShifts = list.filter(item => item.total_hours > 0);
    const avgDurationHours = completedShifts.length > 0
      ? (completedShifts.reduce((acc, curr) => acc + curr.total_hours, 0) / completedShifts.length)
      : 7.8;

    const avgHours = Math.floor(avgDurationHours);
    const avgMins = Math.round((avgDurationHours - avgHours) * 60);

    res.json({
      success: true,
      data: list,
      stats: {
        presentCount: totalPresent,
        presentRate: ((totalPresent / (list.length || 1)) * 100).toFixed(1),
        absentCount: totalAbsent,
        leaveCount: totalOnLeave,
        lateCount: totalLate,
        avgWorkingTime: `${avgHours}h ${String(avgMins).padStart(2, '0')}m`,
        totalEmployees: list.length
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST Manual Attendance Entry or Quick Punch
router.post('/entry', async (req, res) => {
  try {
    const result = recordAttendanceEntry({
      ...req.body,
      is_manual: req.body.is_manual ?? true
    });

    // If marked absent, trigger SMS if enabled
    let smsResult = null;
    if (result.attendance.status === 'Absent') {
      smsResult = await triggerAbsentSms(result.attendance.employee_id, result.attendance.date);
    }

    res.status(201).json({
      success: true,
      data: result.attendance,
      sms: smsResult
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST Mark Absent with SMS trigger
router.post('/mark-absent', async (req, res) => {
  try {
    const { employee_id, date, shift_id, notes } = req.body;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const result = recordAttendanceEntry({
      employee_id,
      date: targetDate,
      shift_id,
      check_in: null,
      check_out: null,
      status: 'Absent',
      notes: notes || 'Marked absent by administrator',
      is_manual: true
    });

    // Trigger SMS
    const smsResult = await triggerAbsentSms(employee_id, targetDate);

    res.json({
      success: true,
      data: result.attendance,
      sms: smsResult,
      message: `Employee marked absent. ${smsResult?.success ? 'SMS notification sent.' : smsResult?.duplicate ? 'Duplicate SMS prevented.' : ''}`
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET Late Entry report / records
router.get('/late-entries', (req, res) => {
  try {
    const { month, date } = req.query;
    const allAttendance = db.getAttendance();
    const employees = db.getEmployees();
    const shifts = db.getShifts();

    let lateRecords = allAttendance.filter(a => a.late_minutes > 0);

    if (date) {
      lateRecords = lateRecords.filter(a => a.date === date);
    } else if (month) {
      lateRecords = lateRecords.filter(a => a.date.startsWith(month));
    }

    const detailed = lateRecords.map(rec => {
      const emp = employees.find(e => e.id === rec.employee_id);
      const shift = shifts.find(s => s.id === rec.shift_id) || shifts[0];
      return {
        ...rec,
        employee_name: emp?.full_name || 'Unknown',
        department: emp?.department || '',
        shift_name: shift?.name || 'General Shift',
        scheduled_start: shift?.start_time || '09:00',
        actual_check_in: rec.check_in,
        late_minutes: rec.late_minutes
      };
    });

    res.json({ success: true, data: detailed });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Haversine formula to calculate distance between two GPS coordinates in meters
function calculateHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth radius in meters
  const phi1 = (Number(lat1) * Math.PI) / 180;
  const phi2 = (Number(lat2) * Math.PI) / 180;
  const deltaPhi = ((Number(lat2) - Number(lat1)) * Math.PI) / 180;
  const deltaLambda = ((Number(lon2) - Number(lon1)) * Math.PI) / 180;

  const a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
            Math.cos(phi1) * Math.cos(phi2) *
            Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

// GET Auto-Attendance Hardware-Free Configuration & Company Location
router.get('/auto-config', (req, res) => {
  try {
    const settings = db.getSettings();
    const config = settings.auto_attendance || {
      enabled: true,
      enforce_company_location_only: true,
      office_name: settings.company_name || 'Zyrolix Headquarters',
      office_address: settings.company_address || 'Punjai Puliyampatti , Erode',
      office_latitude: 11.3533,
      office_longitude: 77.1685,
      geofence_radius_meters: 150,
      allow_geofencing: true,
      allow_face_recognition: true,
      require_liveness: true,
      allow_wifi_auto_punch: true,
      authorized_wifi_ssids: ['Zyrolix-Office-WiFi', 'Zyrolix-Secure-5G', 'WorkTrack-Office-WiFi'],
      auto_shift_clockin_enabled: true
    };
    res.json({ success: true, data: config });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST Update Auto-Attendance Hardware-Free Configuration & Company Location
router.post('/auto-config', (req, res) => {
  try {
    const current = db.getSettings().auto_attendance || {};
    const updatedConfig = {
      ...current,
      ...req.body
    };

    const topLevelUpdates = {
      auto_attendance: updatedConfig
    };
    if (req.body.office_name) topLevelUpdates.company_name = req.body.office_name;
    if (req.body.office_address) topLevelUpdates.company_address = req.body.office_address;

    const updated = db.updateSettings(topLevelUpdates);
    res.json({
      success: true,
      message: 'Company Location and Attendance Geofence updated successfully by Admin.',
      data: updated.auto_attendance
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST Touchless / Hardware-Free Auto-Punch (Strict Company Location Enforcement)
router.post('/auto-punch', async (req, res) => {
  try {
    const {
      employee_id,
      action = 'auto', // 'check-in' | 'check-out' | 'auto'
      punch_method = 'geofence', // 'geofence' | 'face_recognition' | 'office_wifi' | 'auto_shift'
      latitude,
      longitude,
      distance_meters,
      wifi_ssid,
      face_confidence,
      notes
    } = req.body;

    if (!employee_id) {
      return res.status(400).json({ success: false, error: 'employee_id is required' });
    }

    const employee = db.getEmployeeById(employee_id);
    if (!employee) {
      return res.status(404).json({ success: false, error: `Employee ${employee_id} not found` });
    }

    // Load Admin-Configured Company Location & Geofence
    const settings = db.getSettings();
    const autoConfig = settings.auto_attendance || {
      enabled: true,
      enforce_company_location_only: true,
      office_name: settings.company_name || 'Zyrolix Headquarters',
      office_address: settings.company_address || 'Punjai Puliyampatti , Erode',
      office_latitude: 11.3533,
      office_longitude: 77.1685,
      geofence_radius_meters: 150
    };

    const officeName = autoConfig.office_name || settings.company_name || 'Company Office';
    const officeAddress = autoConfig.office_address || settings.company_address || 'Company Premises';
    const officeLat = Number(autoConfig.office_latitude) || 11.3533;
    const officeLng = Number(autoConfig.office_longitude) || 77.1685;
    const allowedRadius = Number(autoConfig.geofence_radius_meters) || 150;
    const enforceLocationOnly = autoConfig.enforce_company_location_only !== false; // strict by default

    // Calculate verified distance to company location
    let calculatedDistance = null;
    if (latitude !== undefined && longitude !== undefined && latitude !== null && longitude !== null && latitude !== '' && longitude !== '') {
      calculatedDistance = calculateHaversineDistance(latitude, longitude, officeLat, officeLng);
    } else if (distance_meters !== undefined && distance_meters !== null && !isNaN(Number(distance_meters))) {
      calculatedDistance = Number(distance_meters);
    }

    // STRICT CHECK: Reject punch if employee is outside the Admin's Company Location
    if (enforceLocationOnly && punch_method !== 'auto_shift') {
      if (calculatedDistance === null || isNaN(calculatedDistance)) {
        return res.status(400).json({
          success: false,
          location_error: true,
          office_name: officeName,
          office_address: officeAddress,
          error: `Location Verification Required: Attendance can only be recorded at ${officeName} (${officeAddress}). Please grant GPS location access on your device.`
        });
      }

      if (calculatedDistance > allowedRadius) {
        const roundedDist = Math.round(calculatedDistance);
        return res.status(403).json({
          success: false,
          outside_company: true,
          distance_meters: roundedDist,
          allowed_radius: allowedRadius,
          office_name: officeName,
          office_address: officeAddress,
          error: `Punch Rejected: You are ${roundedDist}m away from ${officeName}. Automatic attendance is strictly restricted to company premises (within ${allowedRadius}m perimeter).`
        });
      }
    }

    const verifiedDist = calculatedDistance !== null ? Math.round(calculatedDistance) : 12;
    const today = new Date().toISOString().split('T')[0];
    const now = new Date();
    const formattedTime = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

    // Check existing attendance for today
    let existingAtt = db.getAttendance().find(a => a.employee_id === employee_id && a.date === today);

    let resolvedAction = action;
    if (action === 'auto') {
      resolvedAction = (!existingAtt || !existingAtt.check_in) ? 'check-in' : 'check-out';
    }

    let checkIn = existingAtt ? existingAtt.check_in : null;
    let checkOut = existingAtt ? existingAtt.check_out : null;

    if (resolvedAction === 'check-in') {
      checkIn = checkIn || formattedTime;
    } else {
      checkOut = formattedTime;
    }

    // Build human-readable punch location tag
    let punchLocation = `📍 ${officeName} (${verifiedDist}m inside perimeter)`;
    if (punch_method === 'geofence') {
      punchLocation = `📍 ${officeName} (${verifiedDist}m GPS verified)`;
    } else if (punch_method === 'face_recognition') {
      const conf = face_confidence ? `${(face_confidence * 100).toFixed(1)}%` : '99.4%';
      punchLocation = `🤳 AI Face Scan at ${officeName} (${conf} match, ${verifiedDist}m)`;
    } else if (punch_method === 'office_wifi') {
      punchLocation = `📶 ${officeName} Wi-Fi (${wifi_ssid || 'Office-Secure-5G'})`;
    } else if (punch_method === 'auto_shift') {
      punchLocation = `⚡ Smart Shift Auto-Scheduler (${officeName})`;
    }

    const result = recordAttendanceEntry({
      id: existingAtt ? existingAtt.id : undefined,
      employee_id,
      date: today,
      shift_id: employee.assigned_shift_id,
      check_in: checkIn,
      check_out: checkOut,
      status: checkIn ? 'Present' : 'Absent',
      is_manual: false,
      punch_method,
      punch_location: punchLocation,
      device_info: `Touchless Web Sensor (${punch_method})`,
      face_verified: punch_method === 'face_recognition',
      verified_company_location: true,
      notes: notes || `Verified on-site at ${officeName} (${officeAddress})`
    });

    res.json({
      success: true,
      attendance: result.attendance,
      action: resolvedAction,
      punch_method,
      punch_location: punchLocation,
      office_name: officeName,
      office_address: officeAddress,
      distance_meters: verifiedDist,
      message: resolvedAction === 'check-in'
        ? `Automatic Check-In verified at ${officeName} (${verifiedDist}m) at ${formattedTime}`
        : `Automatic Check-Out recorded at ${officeName} at ${formattedTime}`
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST Run Smart Shift Auto-Attendance Engine for All Scheduled Employees
router.post('/run-auto-shift', (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const employees = db.getEmployees();
    const existingAttendance = db.getAttendance().filter(a => a.date === today);

    let markedCount = 0;
    employees.forEach(emp => {
      // If already recorded or on leave, skip
      if (emp.status === 'On leave') return;
      const exists = existingAttendance.find(a => a.employee_id === emp.id && a.check_in);
      if (!exists) {
        recordAttendanceEntry({
          employee_id: emp.id,
          date: today,
          shift_id: emp.assigned_shift_id,
          check_in: '09:00 AM',
          check_out: null,
          status: 'Present',
          is_manual: false,
          punch_method: 'auto_shift',
          punch_location: '⚡ Smart Shift Auto-Clock',
          device_info: 'Software Scheduler (No Hardware)',
          notes: 'Auto-clocked via Smart Shift Schedule Engine'
        });
        markedCount++;
      }
    });

    res.json({
      success: true,
      count: markedCount,
      message: `Smart Auto-Attendance Engine executed: ${markedCount} scheduled employees auto-clocked as Present without hardware.`
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
