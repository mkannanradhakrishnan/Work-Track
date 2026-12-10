export const API_ROOT = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
export const apiUrl = (path) => `${API_ROOT}${path.startsWith('/') ? path : `/${path}`}`;
const BASE_URL = apiUrl('/api');

export async function parseJsonSafe(res) {
  const raw = await res.text();
  if (!raw || !raw.trim()) {
    return null;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return { __nonJson: true, raw };
  }
}

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;

  let companyId = null;
  try {
    const saved = localStorage.getItem('worktrack_active_company');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.id) companyId = parsed.id;
    }
  } catch (e) {}

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(companyId ? { 'x-company-id': companyId } : {}),
      ...options.headers
    },
    ...options
  };

  try {
    const res = await fetch(url, config);
    const data = await parseJsonSafe(res);

    if (data === null || data.__nonJson) {
      const isRemoteHostWithoutApiUrl =
        !API_ROOT &&
        typeof window !== 'undefined' &&
        !['localhost', '127.0.0.1'].includes(window.location.hostname);

      if (isRemoteHostWithoutApiUrl) {
        throw new Error(
          'Backend API URL is not configured (VITE_API_URL missing). Connect your deployed frontend to the Express/MySQL server.'
        );
      }
      throw new Error(
        `Backend returned an invalid or empty JSON response (HTTP ${res.status} on ${endpoint}). Please ensure the API server is running.`
      );
    }

    if (!res.ok) {
      throw new Error(data.error || `HTTP error ${res.status}`);
    }
    return data;
  } catch (err) {
    console.error(`API Error on ${endpoint}:`, err);
    throw err;
  }
}

export const api = {
  // Dashboard
  getDashboardOverview: (date = '2026-11-13') => request(`/dashboard/overview?date=${date}`),

  // Employees
  getEmployees: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/employees${qs ? `?${qs}` : ''}`);
  },
  getEmployee: (id) => request(`/employees/${id}`),
  createEmployee: (data) => request('/employees', { method: 'POST', body: JSON.stringify(data) }),
  updateEmployee: (id, data) => request(`/employees/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteEmployee: (id) => request(`/employees/${id}`, { method: 'DELETE' }),

  // Shifts
  getShifts: () => request('/shifts'),
  createShift: (data) => request('/shifts', { method: 'POST', body: JSON.stringify(data) }),
  updateShift: (id, data) => request(`/shifts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteShift: (id) => request(`/shifts/${id}`, { method: 'DELETE' }),
  assignShiftEmployees: (shiftId, employee_ids) => request(`/shifts/${shiftId}/assign`, { method: 'POST', body: JSON.stringify({ employee_ids }) }),
  notifyShiftReminders: (data = {}) => request('/shifts/notify-reminders', { method: 'POST', body: JSON.stringify(data) }),
  getShiftReminderStatus: () => request('/shifts/reminders/status'),

  // Attendance
  getAttendance: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/attendance${qs ? `?${qs}` : ''}`);
  },
  recordAttendance: (data) => request('/attendance/entry', { method: 'POST', body: JSON.stringify(data) }),
  autoPunch: (data) => request('/attendance/auto-punch', { method: 'POST', body: JSON.stringify(data) }),
  runAutoShift: () => request('/attendance/run-auto-shift', { method: 'POST' }),
  getAutoAttendanceConfig: () => request('/attendance/auto-config'),
  updateAutoAttendanceConfig: (data) => request('/attendance/auto-config', { method: 'POST', body: JSON.stringify(data) }),
  markAbsent: (data) => request('/attendance/mark-absent', { method: 'POST', body: JSON.stringify(data) }),
  getLateEntries: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/attendance/late-entries${qs ? `?${qs}` : ''}`);
  },

  // Overtime
  getOvertime: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/overtime${qs ? `?${qs}` : ''}`);
  },
  updateOvertimeStatus: (id, data) => request(`/overtime/${id}/status`, { method: 'PUT', body: JSON.stringify(data) }),

  // Leaves
  getLeaves: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/leaves${qs ? `?${qs}` : ''}`);
  },
  applyLeave: (data) => request('/leaves', { method: 'POST', body: JSON.stringify(data) }),
  updateLeaveStatus: (id, data) => request(`/leaves/${id}/status`, { method: 'PUT', body: JSON.stringify(data) }),
  allocatePaidLeaves: (data) => request('/leaves/allocate-paid-leaves', { method: 'POST', body: JSON.stringify(data) }),
  getLeaveBalance: (empId) => request(`/leaves/balance/${empId}`),

  // Payroll
  getPayroll: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/payroll${qs ? `?${qs}` : ''}`);
  },
  generatePayroll: (data) => request('/payroll/generate', { method: 'POST', body: JSON.stringify(data) }),
  getPayslip: (id) => request(`/payroll/${id}/payslip`),

  // Reports
  getAnalytics: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/reports/analytics${qs ? `?${qs}` : ''}`);
  },
  getModularReport: (reportType, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/reports/type/${reportType}${qs ? `?${qs}` : ''}`);
  },
  getExportData: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/reports/export-data${qs ? `?${qs}` : ''}`);
  },

  // Settings & External MySQL Status
  getSettings: () => request('/settings'),
  updateSettings: (data) => request('/settings', { method: 'PUT', body: JSON.stringify(data) }),
  getDatabaseStatus: () => request('/settings/database-status'),
  syncMySql: () => request('/settings/sync-mysql', { method: 'POST' }),

  // Companies & Portals
  getCompanies: () => request('/companies'),
  createCompany: (data) => request('/companies/create', { method: 'POST', body: JSON.stringify(data) }),

  // SMS
  getSmsLogs: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/sms/logs${qs ? `?${qs}` : ''}`);
  },
  sendManualSms: (data) => request('/sms/send-manual', { method: 'POST', body: JSON.stringify(data) }),
  testAbsenceSms: (data) => request('/sms/test-absence-trigger', { method: 'POST', body: JSON.stringify(data) }),

  // Auth & Password Reset
  requestPasswordResetOtp: (data) => request('/auth/forgot-password/request-otp', { method: 'POST', body: JSON.stringify(data) }),
  verifyPasswordResetOtp: (data) => request('/auth/forgot-password/verify-otp', { method: 'POST', body: JSON.stringify(data) }),
  resetPasswordWithOtp: (data) => request('/auth/forgot-password/reset-password', { method: 'POST', body: JSON.stringify(data) }),

  // Employee & Team Chat (Common Feed & Private DMs for Assigning Works & Clarifying Doubts)
  getChatMessages: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/chat/messages${qs ? `?${qs}` : ''}`);
  },
  sendChatMessage: (data) => request('/chat/messages', { method: 'POST', body: JSON.stringify(data) }),
  updateChatMessage: (id, data) => request(`/chat/messages/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  getChatUsers: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/chat/users${qs ? `?${qs}` : ''}`);
  }
};
