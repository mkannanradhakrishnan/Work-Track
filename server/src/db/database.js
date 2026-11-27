import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';
import {
  defaultSettings,
  defaultShifts,
  generateFullEmployeeList,
  defaultAttendance,
  defaultOvertime,
  defaultLeaves,
  defaultPayroll,
  defaultSmsLogs,
  defaultActivities,
  defaultMessages
} from './seedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'worktrack_db.json');

// Initialize Supabase if credentials are provided
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
export const supabase = (supabaseUrl && supabaseKey) ? createClient(supabaseUrl, supabaseKey) : null;

// In-memory cache + persistent JSON file backup
let dbCache = null;

function ensureDataDirectory() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadDatabase() {
  if (dbCache) return dbCache;

  ensureDataDirectory();

  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      dbCache = JSON.parse(raw);
      // Ensure all collections exist
      if (!dbCache.settings) {
        dbCache.settings = { ...defaultSettings };
      } else {
        dbCache.settings = { ...defaultSettings, ...dbCache.settings };
      }
      if (!dbCache.shifts) dbCache.shifts = [...defaultShifts];
      if (!dbCache.employees || dbCache.employees.length === 0) dbCache.employees = generateFullEmployeeList();
      if (!dbCache.attendance) dbCache.attendance = [...defaultAttendance];
      if (!dbCache.overtime) dbCache.overtime = [...defaultOvertime];
      if (!dbCache.leaves) dbCache.leaves = [...defaultLeaves];
      if (!dbCache.payroll) dbCache.payroll = [...defaultPayroll];
      if (!dbCache.smsLogs) dbCache.smsLogs = [...defaultSmsLogs];
      if (!dbCache.activities) dbCache.activities = [...defaultActivities];
      if (!dbCache.messages) dbCache.messages = [...defaultMessages];
      if (!dbCache.employers) {
        dbCache.employers = [
          {
            id: 'emp-admin-01',
            name: 'Alex Morgan',
            email: 'admin@worktrack.co',
            title: 'Workspace Administrator',
            access_level: 'Super Admin',
            permissions: ['all'],
            created_at: '2026-01-01'
          }
        ];
      }
      if (!dbCache.companies || dbCache.companies.length === 0) {
        dbCache.companies = [
          {
            id: 'comp-acme-default',
            code: 'ACME',
            name: 'Acme Technologies',
            industry: 'Information Technology & Services',
            currency: 'USD',
            currency_symbol: '$',
            email: 'people@acme.co',
            phone: '+1 (212) 555-0100',
            address: '125 Park Avenue, New York, NY 10017',
            is_default: true,
            created_at: '2026-01-01'
          }
        ];
      }
      return dbCache;
    } catch (e) {
      console.error('Failed to parse existing DB file. Re-initializing seed.', e);
    }
  }

  // Initialize fresh database
  dbCache = {
    settings: { ...defaultSettings },
    shifts: [...defaultShifts],
    employees: generateFullEmployeeList(),
    attendance: [...defaultAttendance],
    overtime: [...defaultOvertime],
    leaves: [...defaultLeaves],
    payroll: [...defaultPayroll],
    smsLogs: [...defaultSmsLogs],
    activities: [...defaultActivities],
    messages: [...defaultMessages],
    companies: [
      {
        id: 'comp-acme-default',
        code: 'ACME',
        name: 'Acme Technologies',
        industry: 'Information Technology & Services',
        currency: 'USD',
        currency_symbol: '$',
        email: 'people@acme.co',
        phone: '+1 (212) 555-0100',
        address: '125 Park Avenue, New York, NY 10017',
        is_default: true,
        created_at: '2026-01-01'
      }
    ]
  };

  saveDatabase();
  return dbCache;
}

export function saveDatabase() {
  if (!dbCache) return;
  ensureDataDirectory();
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(dbCache, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing database to disk:', err);
  }
}

// Helper methods for queries
export const db = {
  get: () => loadDatabase(),
  save: () => saveDatabase(),

  // Settings
  getSettings: () => loadDatabase().settings,
  updateSettings: (newSettings) => {
    const data = loadDatabase();
    data.settings = { ...data.settings, ...newSettings };
    saveDatabase();
    return data.settings;
  },

  // Shifts
  getShifts: () => loadDatabase().shifts,
  getShiftById: (id) => loadDatabase().shifts.find(s => s.id === id),
  saveShift: (shift) => {
    const data = loadDatabase();
    const idx = data.shifts.findIndex(s => s.id === shift.id);
    if (idx >= 0) {
      data.shifts[idx] = { ...data.shifts[idx], ...shift };
    } else {
      data.shifts.push(shift);
    }
    saveDatabase();
    return shift;
  },
  deleteShift: (id) => {
    const data = loadDatabase();
    data.shifts = data.shifts.filter(s => s.id !== id);
    saveDatabase();
    return true;
  },

  // Employees
  getEmployees: () => loadDatabase().employees,
  getEmployeeById: (id) => loadDatabase().employees.find(e => e.id === id),
  saveEmployee: (emp) => {
    const data = loadDatabase();
    const idx = data.employees.findIndex(e => e.id === emp.id);
    if (idx >= 0) {
      data.employees[idx] = { ...data.employees[idx], ...emp };
    } else {
      data.employees.push(emp);
    }
    saveDatabase();
    return emp;
  },
  deleteEmployee: (id) => {
    const data = loadDatabase();
    data.employees = data.employees.filter(e => e.id !== id);
    saveDatabase();
    return true;
  },

  // Attendance
  getAttendance: () => loadDatabase().attendance,
  getAttendanceById: (id) => loadDatabase().attendance.find(a => a.id === id),
  saveAttendance: (att) => {
    const data = loadDatabase();
    const idx = data.attendance.findIndex(a => a.id === att.id);
    if (idx >= 0) {
      data.attendance[idx] = { ...data.attendance[idx], ...att };
    } else {
      data.attendance.unshift(att);
    }
    saveDatabase();
    return att;
  },
  deleteAttendance: (id) => {
    const data = loadDatabase();
    data.attendance = data.attendance.filter(a => a.id !== id);
    saveDatabase();
    return true;
  },

  // Overtime
  getOvertime: () => loadDatabase().overtime,
  saveOvertime: (ot) => {
    const data = loadDatabase();
    const idx = data.overtime.findIndex(o => o.id === ot.id);
    if (idx >= 0) {
      data.overtime[idx] = { ...data.overtime[idx], ...ot };
    } else {
      data.overtime.unshift(ot);
    }
    saveDatabase();
    return ot;
  },

  // Leaves
  getLeaves: () => loadDatabase().leaves,
  saveLeave: (leave) => {
    const data = loadDatabase();
    const idx = data.leaves.findIndex(l => l.id === leave.id);
    if (idx >= 0) {
      data.leaves[idx] = { ...data.leaves[idx], ...leave };
    } else {
      data.leaves.unshift(leave);
    }
    saveDatabase();
    return leave;
  },
  getEmployeeLeaveBalance: (employeeId) => {
    const data = loadDatabase();
    const emp = data.employees?.find(e => e.id === employeeId);
    const settings = data.settings || {};
    const allocated = Number(emp?.allocated_paid_leaves ?? settings.default_paid_leaves_per_year ?? 18);

    const approvedPaidLeaves = (data.leaves || []).filter(l =>
      l.employee_id === employeeId &&
      (l.is_paid !== false) &&
      l.status === 'Approved'
    );
    const used = approvedPaidLeaves.reduce((sum, l) => sum + (Number(l.days_count) || 1), 0);
    const remaining = Math.max(0, allocated - used);

    return {
      allocated,
      used,
      remaining
    };
  },

  // Payroll
  getPayroll: () => loadDatabase().payroll,
  savePayroll: (record) => {
    const data = loadDatabase();
    const idx = data.payroll.findIndex(p => p.id === record.id);
    if (idx >= 0) {
      data.payroll[idx] = { ...data.payroll[idx], ...record };
    } else {
      data.payroll.unshift(record);
    }
    saveDatabase();
    return record;
  },

  // SMS Logs
  getSmsLogs: () => loadDatabase().smsLogs,
  saveSmsLog: (log) => {
    const data = loadDatabase();
    data.smsLogs.unshift(log);
    saveDatabase();
    return log;
  },

  // Employers & Access Levels
  getEmployers: () => {
    const data = loadDatabase();
    if (!data.employers) {
      data.employers = [
        {
          id: 'emp-admin-01',
          name: 'Alex Morgan',
          email: 'admin@worktrack.co',
          title: 'Workspace Administrator',
          access_level: 'Super Admin',
          permissions: ['all'],
          created_at: '2026-01-01'
        }
      ];
      saveDatabase();
    }
    return data.employers;
  },
  saveEmployer: (employer) => {
    const data = loadDatabase();
    if (!data.employers) data.employers = [];
    const idx = data.employers.findIndex(e => e.id === employer.id || e.email.toLowerCase() === employer.email.toLowerCase());
    if (idx >= 0) {
      data.employers[idx] = { ...data.employers[idx], ...employer };
    } else {
      data.employers.unshift(employer);
    }
    saveDatabase();
    return employer;
  },

  // Companies & Multi-Tenant Portals
  getCompanies: () => {
    const data = loadDatabase();
    if (!data.companies || data.companies.length === 0) {
      data.companies = [
        {
          id: 'comp-acme-default',
          code: 'ACME',
          name: 'Acme Technologies',
          industry: 'Information Technology & Services',
          currency: 'USD',
          currency_symbol: '$',
          email: 'people@acme.co',
          phone: '+1 (212) 555-0100',
          address: '125 Park Avenue, New York, NY 10017',
          is_default: true,
          created_at: '2026-01-01'
        }
      ];
      saveDatabase();
    }
    return data.companies;
  },
  getCompanyById: (id) => {
    const companies = db.getCompanies();
    return companies.find(c => c.id === id || c.code.toLowerCase() === id.toLowerCase());
  },
  saveCompany: (company) => {
    const data = loadDatabase();
    if (!data.companies) data.companies = [];
    const idx = data.companies.findIndex(c => c.id === company.id);
    if (idx >= 0) {
      data.companies[idx] = { ...data.companies[idx], ...company };
    } else {
      data.companies.unshift(company);
    }
    saveDatabase();
    return company;
  },
  createCompanyPortal: ({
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
  }) => {
    const data = loadDatabase();
    if (!data.companies) data.companies = [];

    const compId = `comp-${Date.now()}`;
    const cleanCode = (code || name.replace(/[^a-zA-Z]/g, '').slice(0, 4)).toUpperCase();
    const currSym = currency_symbol || (currency === 'INR' ? '₹' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$');

    const newCompany = {
      id: compId,
      code: cleanCode,
      name: name.trim(),
      industry: industry || 'Technology & Business Services',
      currency: currency || 'USD',
      currency_symbol: currSym,
      email: adminEmail?.trim() || `admin@${cleanCode.toLowerCase()}.com`,
      phone: adminPhone || '',
      country,
      is_default: false,
      created_at: new Date().toISOString()
    };

    data.companies.unshift(newCompany);

    // Create Super Admin employer for this company
    const newAdmin = {
      id: `emp-${compId}-admin`,
      company_id: compId,
      company_name: name.trim(),
      name: adminName?.trim() || `${name} Admin`,
      email: adminEmail?.trim() || `admin@${cleanCode.toLowerCase()}.com`,
      phone: adminPhone || '',
      title: 'Managing Director & Workspace Owner',
      access_level: 'Super Admin',
      permissions: ['dashboard', 'employees', 'attendance', 'shifts', 'overtime', 'payroll', 'leaves', 'sms', 'reports', 'settings'],
      created_at: new Date().toISOString()
    };
    if (!data.employers) data.employers = [];
    data.employers.unshift(newAdmin);

    // Clean Directory: No sample employees added for new company portals.
    // The admin will add their own real company employees inside the portal.

    db.addActivity(
      `Company Portal Created: ${name.trim()}`,
      `Registered new company workspace with code ${cleanCode} and admin ${newAdmin.name}`,
      'company'
    );

    saveDatabase();
    return { company: newCompany, admin: newAdmin };
  },

  // Activities
  getActivities: () => loadDatabase().activities,
  addActivity: (title, description, type = 'general') => {
    const data = loadDatabase();
    const act = {
      id: `act-${Date.now()}`,
      title,
      description,
      type,
      created_at: new Date().toISOString()
    };
    data.activities.unshift(act);
    if (data.activities.length > 50) data.activities.pop();
    saveDatabase();
    return act;
  },

  // Chat Messages (Common Team Feed & Private 1-on-1 Chats)
  getMessages: () => {
    const data = loadDatabase();
    if (!data.messages) data.messages = [...defaultMessages];
    return data.messages;
  },
  getMessageById: (id) => (loadDatabase().messages || []).find(m => m.id === id),
  saveMessage: (msg) => {
    const data = loadDatabase();
    if (!data.messages) data.messages = [...defaultMessages];
    const idx = data.messages.findIndex(m => m.id === msg.id);
    if (idx >= 0) {
      data.messages[idx] = { ...data.messages[idx], ...msg };
    } else {
      data.messages.push(msg);
    }
    saveDatabase();
    return msg;
  },
  updateMessage: (id, updates) => {
    const data = loadDatabase();
    if (!data.messages) data.messages = [...defaultMessages];
    const idx = data.messages.findIndex(m => m.id === id);
    if (idx >= 0) {
      data.messages[idx] = { ...data.messages[idx], ...updates };
      saveDatabase();
      return data.messages[idx];
    }
    return null;
  },
  deleteMessage: (id) => {
    const data = loadDatabase();
    if (!data.messages) return false;
    const lenBefore = data.messages.length;
    data.messages = data.messages.filter(m => m.id !== id);
    saveDatabase();
    return data.messages.length < lenBefore;
  }
};
