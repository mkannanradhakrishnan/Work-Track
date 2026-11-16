import { db } from '../db/database.js';

/**
 * Replace placeholders in template with dynamic values
 */
export function formatSmsMessage(template, variables) {
  let message = template;
  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`\\{${key}\\}`, 'g');
    message = message.replace(regex, value || '');
  }
  return message;
}

/**
 * Dispatch an SMS using Twilio, MSG91, or simulated provider
 */
export async function sendSmsNotification({
  employeeId,
  phone,
  messageBody,
  messageType = 'manual',
  dateFor = new Date().toISOString().split('T')[0]
}) {
  const settings = db.getSettings();
  const employee = db.getEmployeeById(employeeId);
  const targetPhone = phone || employee?.phone;

  if (!targetPhone) {
    const failedLog = {
      id: `sms-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      employee_id: employeeId || 'UNKNOWN',
      phone: 'N/A',
      message_type: messageType,
      date_for: dateFor,
      message_body: messageBody,
      status: 'Failed',
      error_message: 'Employee phone number is missing or invalid.',
      sent_at: new Date().toISOString()
    };
    db.saveSmsLog(failedLog);
    return { success: false, error: 'Phone number missing', log: failedLog };
  }

  // Duplicate Absence SMS Prevention
  if (messageType === 'absence_alert') {
    const existingLogs = db.getSmsLogs().filter(l => {
      return l.employee_id === employeeId &&
        l.date_for === dateFor &&
        l.message_type === 'absence_alert' &&
        l.status === 'Sent';
    });

    if (existingLogs.length > 0) {
      console.log(`[SMS Prevention] Duplicate absence SMS blocked for ${employeeId} on ${dateFor}`);
      return {
        success: false,
        duplicate: true,
        message: `Absence SMS has already been sent to this employee on ${dateFor}. Duplicate prevented.`,
        existingLog: existingLogs[0]
      };
    }
  }

  const logId = `sms-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  let sendStatus = 'Pending';
  let responseInfo = '';
  let errorMessage = null;

  try {
    const provider = settings.sms_provider || 'twilio';

    if (provider === 'twilio' && settings.sms_account_sid && settings.sms_auth_token) {
      // Direct Twilio REST API integration
      const auth = Buffer.from(`${settings.sms_account_sid}:${settings.sms_auth_token}`).toString('base64');
      const params = new URLSearchParams({
        To: targetPhone,
        From: settings.sms_from_phone || '+18005550199',
        Body: messageBody
      });

      const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${settings.sms_account_sid}/Messages.json`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: params.toString()
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.message || `Twilio error ${resp.status}`);
      }

      sendStatus = 'Sent';
      responseInfo = `Twilio SID: ${data.sid} (${data.status})`;
    } else if (provider === 'msg91' && settings.sms_msg91_auth_key) {
      // MSG91 Flow API integration
      const payload = {
        template_id: settings.sms_msg91_dlt_template_id || 'DEFAULT_TEMPLATE',
        short_url: '0',
        recipients: [
          {
            mobiles: targetPhone.replace(/[^0-9]/g, ''),
            message: messageBody,
            sender: settings.sms_msg91_sender_id || 'WRKTRK'
          }
        ]
      };

      const resp = await fetch('https://api.msg91.com/api/v5/flow/', {
        method: 'POST',
        headers: {
          'authkey': settings.sms_msg91_auth_key,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await resp.json();
      if (!resp.ok || data.type === 'error') {
        throw new Error(data.message || 'MSG91 gateway error');
      }

      sendStatus = 'Sent';
      responseInfo = `MSG91 Request ID: ${data.request_id || 'OK'}`;
    } else {
      // Secure Simulation / Demo Mode (Credentials not configured yet)
      sendStatus = 'Sent';
      responseInfo = `Simulated Gateway (${provider.toUpperCase()} sandbox): Delivered to ${targetPhone} at ${new Date().toLocaleTimeString()}`;
    }
  } catch (err) {
    sendStatus = 'Failed';
    errorMessage = err.message || 'Failed to dispatch SMS';
    console.error('[SMS Error]', err);
  }

  const logRecord = {
    id: logId,
    employee_id: employeeId,
    phone: targetPhone,
    message_type: messageType,
    date_for: dateFor,
    message_body: messageBody,
    status: sendStatus,
    error_message: errorMessage,
    gateway_response: responseInfo,
    sent_at: new Date().toISOString()
  };

  db.saveSmsLog(logRecord);

  if (sendStatus === 'Sent') {
    db.addActivity(
      `SMS sent to ${employee?.full_name || targetPhone}`,
      `${messageType.replace('_', ' ').toUpperCase()}: "${messageBody.slice(0, 45)}..."`,
      'sms'
    );
  }

  return {
    success: sendStatus === 'Sent',
    status: sendStatus,
    log: logRecord,
    error: errorMessage
  };
}

/**
 * Trigger automated absent SMS notification for an employee
 */
export async function triggerAbsentSms(employeeId, dateFor, customShiftName = null) {
  const settings = db.getSettings();
  if (!settings.sms_auto_notify_absent) {
    return { skipped: true, reason: 'Automated absence SMS is disabled in Settings.' };
  }

  const employee = db.getEmployeeById(employeeId);
  if (!employee) return { success: false, error: 'Employee not found' };

  const shift = db.getShiftById(employee.assigned_shift_id);
  const shiftName = customShiftName || shift?.name || 'General Shift';

  const template = settings.sms_absent_template ||
    'Dear {employee_name}, you have been marked absent on {date} for your assigned {shift_name}. Please contact HR if you believe this is incorrect. – WorkTrack';

  const body = formatSmsMessage(template, {
    employee_name: employee.full_name,
    date: dateFor,
    shift_name: shiftName,
    company_name: settings.company_name
  });

  return await sendSmsNotification({
    employeeId: employee.id,
    phone: employee.phone,
    messageBody: body,
    messageType: 'absence_alert',
    dateFor
  });
}

/**
 * Dispatch Shift Punch Reminder (Check-In or Check-Out) to an employee
 */
export async function triggerShiftPunchReminder({
  employeeId,
  shiftId,
  reminderType = 'check_in', // 'check_in' | 'check_out'
  dateFor = new Date().toISOString().split('T')[0]
}) {
  const settings = db.getSettings();
  const employee = db.getEmployeeById(employeeId);
  if (!employee) return { success: false, error: 'Employee not found' };

  const targetShiftId = shiftId || employee.assigned_shift_id;
  const shift = db.getShiftById(targetShiftId) || { name: 'General Shift', start_time: '09:00', end_time: '18:00' };

  const messageType = reminderType === 'check_out' ? 'shift_checkout_reminder' : 'shift_punch_reminder';

  // Duplicate reminder suppression: don't send multiple identical reminders to the same employee on the same day
  const existingLogs = db.getSmsLogs().filter(l => {
    return l.employee_id === employeeId &&
      l.date_for === dateFor &&
      l.message_type === messageType &&
      l.status === 'Sent';
  });

  if (existingLogs.length > 0) {
    return {
      success: false,
      duplicate: true,
      message: `Shift punch reminder has already been sent to ${employee.full_name} for today (${dateFor}). Duplicate prevented.`,
      existingLog: existingLogs[0]
    };
  }

  let template = '';
  if (reminderType === 'check_out') {
    template = settings.sms_shift_checkout_reminder_template ||
      'Dear {employee_name}, your shift {shift_name} ends at {end_time}. Please log in to WorkTrack and punch check-out. – {company_name}';
  } else {
    template = settings.sms_shift_reminder_template ||
      'Dear {employee_name}, your shift {shift_name} starts at {start_time}. Please log in to WorkTrack to punch your attendance. – {company_name}';
  }

  const messageBody = formatSmsMessage(template, {
    employee_name: employee.full_name,
    shift_name: shift.name,
    start_time: shift.start_time,
    end_time: shift.end_time,
    date: dateFor,
    company_name: settings.company_name || 'WorkTrack'
  });

  return await sendSmsNotification({
    employeeId: employee.id,
    phone: employee.phone,
    messageBody,
    messageType,
    dateFor
  });
}
