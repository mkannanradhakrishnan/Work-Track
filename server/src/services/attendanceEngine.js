import { db } from '../db/database.js';

// Convert time string ('09:00 AM', '14:30', '09:22') to minutes from midnight (0 - 1439)
export function parseTimeToMinutes(timeStr) {
  if (!timeStr) return null;
  const str = timeStr.trim();

  // Check 12-hour AM/PM format
  const ampmMatch = str.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (ampmMatch) {
    let hours = parseInt(ampmMatch[1], 10);
    const mins = parseInt(ampmMatch[2], 10);
    const modifier = ampmMatch[4] ? ampmMatch[4].toUpperCase() : null;

    if (modifier === 'PM' && hours < 12) hours += 12;
    if (modifier === 'AM' && hours === 12) hours = 0;
    return hours * 60 + mins;
  }

  // Fallback HH:mm
  const parts = str.split(':');
  if (parts.length >= 2) {
    return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
  }
  return null;
}

// Convert minutes to readable 12-hour format "09:22 AM"
export function formatMinutesToTime(totalMins) {
  if (totalMins === null || isNaN(totalMins)) return '--';
  const norm = ((totalMins % 1440) + 1440) % 1440;
  const hours24 = Math.floor(norm / 60);
  const mins = norm % 60;
  const ampm = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 || 12;
  return `${String(hours12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${ampm}`;
}

// Format decimal hours to "8h 30m"
export function formatDuration(decimalHours) {
  if (!decimalHours || decimalHours <= 0) return '0h 00m';
  const totalMins = Math.round(decimalHours * 60);
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

/**
 * Calculate attendance metrics from check-in and check-out against the assigned shift
 */
export function calculateAttendanceMetrics({
  checkIn,
  checkOut,
  shift,
  settings,
  statusOverride = null
}) {
  const currentSettings = settings || db.getSettings();
  const effectiveGrace = (shift && shift.grace_period_mins !== undefined)
    ? shift.grace_period_mins
    : (currentSettings.late_grace_period_mins || 15);

  const shiftStartMins = shift ? parseTimeToMinutes(shift.start_time) : 9 * 60; // 09:00 default
  const shiftEndMins = shift ? parseTimeToMinutes(shift.end_time) : 17 * 60;     // 17:00 default
  const isOvernight = shift ? (shift.is_overnight || (shiftEndMins < shiftStartMins)) : false;
  const standardHours = shift ? (shift.working_hours || 8) : 8;

  let lateMinutes = 0;
  let totalHours = 0;
  let regularHours = 0;
  let overtimeHours = 0;
  let computedStatus = statusOverride || 'Present';

  const inMins = parseTimeToMinutes(checkIn);
  const outMins = parseTimeToMinutes(checkOut);

  // Calculate Late Arrival
  if (inMins !== null && shiftStartMins !== null) {
    let diff = inMins - shiftStartMins;
    // Handle edge case if overnight shift starts near midnight
    if (diff < -720) diff += 1440;
    if (diff > 720) diff -= 1440;

    if (diff > effectiveGrace) {
      lateMinutes = diff;
    }
  }

  // Calculate Working Duration
  if (inMins !== null && outMins !== null) {
    let diffMins = outMins - inMins;
    if (diffMins < 0 || isOvernight) {
      // Worked overnight across midnight
      if (outMins < inMins) {
        diffMins = (1440 - inMins) + outMins;
      }
    }

    if (diffMins > 0) {
      totalHours = Number((diffMins / 60).toFixed(2));

      // Subtract break duration if employee worked a full shift
      const breakMins = shift?.break_duration_mins || 0;
      let effectiveHours = totalHours;
      if (totalHours >= 6 && breakMins > 0) {
        effectiveHours = Math.max(0, totalHours - (breakMins / 60));
      }

      regularHours = Number(Math.min(effectiveHours, standardHours).toFixed(2));
      overtimeHours = Number(Math.max(0, effectiveHours - standardHours).toFixed(2));

      // Determine half-day if hours are low
      const halfDayThreshold = currentSettings.half_day_min_hours || 4.0;
      if (effectiveHours < halfDayThreshold && !statusOverride) {
        computedStatus = 'Half-day';
      }
    }
  } else if (!inMins && !outMins) {
    // If no punches recorded
    if (!statusOverride || statusOverride === 'Present') {
      computedStatus = 'Absent';
    }
  }

  if (statusOverride) {
    computedStatus = statusOverride;
    if (computedStatus === 'Absent' || computedStatus === 'Leave') {
      totalHours = 0;
      regularHours = 0;
      overtimeHours = 0;
      lateMinutes = 0;
    }
  }

  return {
    totalHours,
    regularHours,
    overtimeHours,
    lateMinutes,
    status: computedStatus,
    isOvernight
  };
}

/**
 * Process and record attendance record, synchronizing overtime and activity log
 */
export function recordAttendanceEntry(payload) {
  const {
    id,
    employee_id,
    date,
    check_in,
    check_out,
    shift_id,
    status,
    notes = '',
    is_manual = false,
    punch_method = 'manual',
    punch_location,
    device_info,
    face_verified = false
  } = payload;

  const employee = db.getEmployeeById(employee_id);
  if (!employee) throw new Error(`Employee ${employee_id} not found`);

  const shift = db.getShiftById(shift_id || employee.assigned_shift_id) || db.getShifts()[0];
  const settings = db.getSettings();

  const metrics = calculateAttendanceMetrics({
    checkIn: check_in,
    checkOut: check_out,
    shift,
    settings,
    statusOverride: status
  });

  const recordId = id || `att-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const resolvedMethod = punch_method || (is_manual ? 'manual' : 'auto_shift');
  const resolvedLocation = punch_location || (
    resolvedMethod === 'geofence' ? 'GPS Geofence (Office Zone)' :
    resolvedMethod === 'face_recognition' ? 'AI WebCam Face Scan' :
    resolvedMethod === 'office_wifi' ? 'Office Wi-Fi Network' :
    resolvedMethod === 'auto_shift' ? 'Auto-Shift Scheduler' : 'Office HQ'
  );

  const attendanceRecord = {
    id: recordId,
    employee_id,
    date,
    shift_id: shift.id,
    check_in: check_in || null,
    check_out: check_out || null,
    total_hours: metrics.totalHours,
    regular_hours: metrics.regularHours,
    overtime_hours: metrics.overtimeHours,
    status: metrics.status,
    late_minutes: metrics.lateMinutes,
    is_manual,
    punch_method: resolvedMethod,
    punch_location: resolvedLocation,
    device_info: device_info || 'Touchless Browser Engine (No Hardware Required)',
    face_verified: Boolean(face_verified),
    notes,
    created_at: new Date().toISOString()
  };

  db.saveAttendance(attendanceRecord);

  // Sync Overtime Record if overtime occurred
  if (metrics.overtimeHours > 0) {
    const otRate = employee.overtime_rate || (employee.salary_type === 'daily'
      ? (employee.daily_rate / 8) * 1.5
      : (employee.monthly_salary / 22 / 8) * 1.5);

    const payment = Number((metrics.overtimeHours * otRate).toFixed(2));

    const existingOt = db.getOvertime().find(o => o.employee_id === employee_id && o.date === date);
    const otRecord = {
      id: existingOt ? existingOt.id : `ot-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      employee_id,
      date,
      regular_hours: metrics.regularHours,
      actual_hours: metrics.totalHours,
      ot_hours: metrics.overtimeHours,
      ot_rate: Number(otRate.toFixed(2)),
      payment,
      status: existingOt ? existingOt.status : 'Pending',
      notes: notes || `Auto-calculated ${metrics.overtimeHours}h OT from attendance`,
      approved_by: existingOt ? existingOt.approved_by : null
    };
    db.saveOvertime(otRecord);
  }

  db.addActivity(
    `Attendance marked for ${employee.full_name}`,
    `Status: ${metrics.status}${metrics.lateMinutes > 0 ? ` (Late: ${metrics.lateMinutes} min)` : ''} on ${date}`,
    'attendance'
  );

  return {
    attendance: attendanceRecord,
    metrics,
    employee
  };
}
