import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiUrl, parseJsonSafe } from '../services/api';

const AuthContext = createContext();

function normalizeCompany(comp) {
  return comp || null;
}

export function AuthProvider({ children }) {
  // Current URL path
  const [currentPath, setCurrentPath] = useState(() => {
    return window.location.pathname || '/';
  });

  // Multi-Company Management (no company portal exists initially)
  const [companies, setCompanies] = useState(() => {
    try {
      const saved = localStorage.getItem('worktrack_companies');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [];
  });
  const [companiesLoaded, setCompaniesLoaded] = useState(false);

  const [activeCompany, setActiveCompany] = useState(() => {
    try {
      const saved = localStorage.getItem('worktrack_active_company');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.id) return parsed;
      }
    } catch (e) {}
    return null;
  });

  // Admin Profile
  const [adminProfile, setAdminProfile] = useState(() => {
    try {
      const saved = localStorage.getItem('worktrack_admin_profile');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      name: 'HR & Workspace Admin',
      email: 'admin@worktrack.co',
      roleTitle: 'HR & Operations Director',
      access_level: 'Super Admin',
      department: 'Executive Administration'
    };
  });

  // User state
  const [currentUser, setCurrentUser] = useState(() => {
    if (window.location.pathname === '/login') {
      try {
        localStorage.removeItem('worktrack_user');
      } catch (e) {}
      return null;
    }

    try {
      const saved = localStorage.getItem('worktrack_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.role) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return null;
  });

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  // Fetch registered companies on mount
  useEffect(() => {
    fetch(apiUrl('/api/companies'))
      .then(res => {
        if (!res.ok) throw new Error('Not ok');
        return parseJsonSafe(res);
      })
      .then(data => {
        if (data?.success && Array.isArray(data.data)) {
          const normalized = data.data.map(normalizeCompany).filter(Boolean);
          setCompanies(normalized);
          setActiveCompany(prev => {
            const matched = prev ? normalized.find(c => c.id === prev.id) : null;
            const next = matched || normalized[0] || null;
            try {
              if (next) localStorage.setItem('worktrack_active_company', JSON.stringify(next));
              else localStorage.removeItem('worktrack_active_company');
            } catch (e) {}
            return next;
          });
          try {
            localStorage.setItem('worktrack_companies', JSON.stringify(normalized));
          } catch (e) {}
        }
        setCompaniesLoaded(true);
      })
      .catch(() => {
        // Fallback to /api/auth/companies
        fetch(apiUrl('/api/auth/companies'))
          .then(res => parseJsonSafe(res))
          .then(data => {
            if (data?.success && Array.isArray(data.data)) {
              const normalized = data.data.map(normalizeCompany).filter(Boolean);
              setCompanies(normalized);
              setActiveCompany(prev => {
                const matched = prev ? normalized.find(c => c.id === prev.id) : null;
                return matched || normalized[0] || null;
              });
              try {
                localStorage.setItem('worktrack_companies', JSON.stringify(normalized));
              } catch (e) {}
            }
          })
          .catch(() => {})
          .finally(() => setCompaniesLoaded(true));
      });
  }, []);

  const switchCompany = (comp) => {
    setActiveCompany(comp);
    try {
      localStorage.setItem('worktrack_active_company', JSON.stringify(comp));
    } catch (e) {}
  };

  const createCompanyPortal = async (formData) => {
    const compId = `comp-${Date.now()}`;
    const cleanCode = (formData.code || formData.name.replace(/[^a-zA-Z]/g, '').slice(0, 4)).toUpperCase();
    const currSym = formData.currency === 'INR' ? '₹' : formData.currency === 'EUR' ? '€' : formData.currency === 'GBP' ? '£' : '$';

    const localCompany = {
      id: compId,
      code: cleanCode,
      name: formData.name.trim(),
      industry: formData.industry || 'Technology & Business Services',
      currency: formData.currency || 'USD',
      currency_symbol: currSym,
      email: formData.adminEmail?.trim() || `admin@${cleanCode.toLowerCase()}.com`,
      phone: formData.adminPhone || '',
      country: formData.country || 'USA',
      is_default: false,
      created_at: new Date().toISOString()
    };

    const localAdmin = {
      role: 'admin',
      id: `emp-${compId}-admin`,
      company_id: compId,
      company_name: formData.name.trim(),
      name: formData.adminName?.trim() || `${formData.name.trim()} Admin`,
      email: formData.adminEmail?.trim() || `admin@${cleanCode.toLowerCase()}.com`,
      phone: formData.adminPhone || '',
      title: 'Managing Director & Workspace Owner',
      access_level: 'Super Admin',
      permissions: ['dashboard', 'employees', 'attendance', 'shifts', 'overtime', 'payroll', 'leaves', 'sms', 'reports', 'settings'],
      department: 'Executive Leadership'
    };

    let serverCompany = localCompany;
    let serverAdmin = localAdmin;

    // Try API endpoints with resilient fallback
    try {
      const res = await fetch(apiUrl('/api/companies/create'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        const data = await parseJsonSafe(res);
        if (data?.company) serverCompany = data.company;
        if (data?.admin) serverAdmin = data.admin;
      } else {
        // Fallback to /api/auth/create-company
        const authRes = await fetch(apiUrl('/api/auth/create-company'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });
        if (authRes.ok) {
          const data = await parseJsonSafe(authRes);
          if (data?.company) serverCompany = data.company;
          if (data?.admin) serverAdmin = data.admin;
        }
      }
    } catch (e) {
      console.warn('Backend create company route error, using local fallback:', e);
    }

    // Update companies state
    setCompanies(prev => {
      const exists = prev.some(c => c.id === serverCompany.id);
      const updated = exists ? prev : [serverCompany, ...prev];
      try {
        localStorage.setItem('worktrack_companies', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });

    // Set as active company
    switchCompany(serverCompany);

    // Login as the Super Admin of the newly created company
    loginAsAdmin(serverAdmin);

    return { company: serverCompany, admin: serverAdmin };
  };

  // Sync popstate
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname || '/';
      setCurrentPath(path);
      if (path === '/login') {
        setCurrentUser(null);
        localStorage.removeItem('worktrack_user');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path) => {
    window.history.pushState(null, '', path);
    setCurrentPath(path);
  };

  const updateAdminProfile = (newProfile) => {
    const updated = { ...adminProfile, ...newProfile };
    setAdminProfile(updated);
    try {
      localStorage.setItem('worktrack_admin_profile', JSON.stringify(updated));
    } catch (e) {}

    if (currentUser?.role === 'admin') {
      const updatedUser = {
        ...currentUser,
        name: updated.name,
        title: updated.roleTitle || updated.title,
        email: updated.email,
        access_level: updated.access_level || currentUser.access_level
      };
      setCurrentUser(updatedUser);
      localStorage.setItem('worktrack_user', JSON.stringify(updatedUser));
    }
    return updated;
  };

  const loginAsAdmin = (customAdmin) => {
    let permissions = customAdmin?.permissions;
    if (!permissions || permissions.includes('all')) {
      const level = customAdmin?.access_level || adminProfile.access_level || 'Super Admin';
      if (level === 'HR Manager') {
        permissions = ['dashboard', 'employees', 'attendance', 'shifts', 'leaves', 'sms', 'reports'];
      } else if (level === 'Payroll & Finance Head' || level === 'Payroll Officer') {
        permissions = ['dashboard', 'overtime', 'payroll', 'reports', 'settings'];
      } else if (level === 'Shift Supervisor') {
        permissions = ['dashboard', 'attendance', 'shifts', 'reports'];
      } else {
        permissions = ['dashboard', 'employees', 'attendance', 'shifts', 'overtime', 'payroll', 'leaves', 'sms', 'reports', 'settings'];
      }
    }

    const adminUser = {
      role: 'admin',
      id: customAdmin?.id || 'admin-01',
      name: customAdmin?.name || adminProfile.name || 'HR & Workspace Admin',
      email: customAdmin?.email || adminProfile.email || 'admin@worktrack.co',
      title: customAdmin?.title || customAdmin?.roleTitle || adminProfile.roleTitle || 'HR & Operations Director',
      access_level: customAdmin?.access_level || adminProfile.access_level || 'Super Admin',
      permissions,
      department: customAdmin?.department || adminProfile.department || 'Executive Administration'
    };
    setCurrentUser(adminUser);
    localStorage.setItem('worktrack_user', JSON.stringify(adminUser));
    setIsLoginModalOpen(false);
    navigateTo('/admin');
    return adminUser;
  };

  const addEmployer = async (employerData) => {
    let permissions = ['dashboard', 'employees', 'attendance', 'shifts', 'overtime', 'payroll', 'leaves', 'sms', 'reports', 'settings'];
    if (employerData.access_level === 'HR Manager') {
      permissions = ['dashboard', 'employees', 'attendance', 'shifts', 'leaves', 'sms', 'reports'];
    } else if (employerData.access_level === 'Payroll & Finance Head' || employerData.access_level === 'Payroll Officer') {
      permissions = ['dashboard', 'overtime', 'payroll', 'reports', 'settings'];
    } else if (employerData.access_level === 'Shift Supervisor') {
      permissions = ['dashboard', 'attendance', 'shifts', 'reports'];
    }

    const employerUser = {
      role: 'admin',
      id: `employer-${Date.now()}`,
      name: employerData.name.trim(),
      email: employerData.email.trim(),
      phone: employerData.phone || '',
      title: employerData.title || 'Operations Manager',
      access_level: employerData.access_level || 'Super Admin',
      permissions,
      department: 'Management'
    };

    try {
      await fetch(apiUrl('/api/auth/add-employer'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(employerData)
      });
    } catch (e) {
      console.warn('Backend add-employer route, saving locally', e);
    }

    // Save to list of employers in localStorage
    try {
      const existing = JSON.parse(localStorage.getItem('worktrack_employers') || '[]');
      existing.unshift(employerUser);
      localStorage.setItem('worktrack_employers', JSON.stringify(existing));
    } catch (e) {}

    loginAsAdmin(employerUser);
    return employerUser;
  };

  const loginAsEmployee = (employeeData) => {
    const empUser = {
      role: 'employee',
      id: employeeData.id,
      name: employeeData.full_name || employeeData.name,
      email: employeeData.email,
      phone: employeeData.phone_number || employeeData.phone,
      department: employeeData.department,
      designation: employeeData.designation,
      salary_type: employeeData.salary_type,
      monthly_salary: employeeData.monthly_salary,
      salary_per_day: employeeData.salary_per_day,
      standard_hours_per_day: employeeData.standard_hours_per_day,
      overtime_rate_per_hour: employeeData.overtime_rate_per_hour,
      assigned_shift_id: employeeData.assigned_shift_id,
      assigned_shift: employeeData.assigned_shift || { name: 'General Shift', start_time: '09:00', end_time: '18:00', grace_period_minutes: 15 }
    };
    setCurrentUser(empUser);
    localStorage.setItem('worktrack_user', JSON.stringify(empUser));
    setIsLoginModalOpen(false);
    navigateTo('/portal');
    return empUser;
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('worktrack_user');
    setIsLoginModalOpen(false);
    navigateTo('/login');
  };

  const isEmployee = currentUser?.role === 'employee';
  const isAdmin = currentUser?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        currentPath,
        companies,
        companiesLoaded,
        activeCompany,
        switchCompany,
        createCompanyPortal,
        adminProfile,
        updateAdminProfile,
        addEmployer,
        navigateTo,
        isEmployee,
        isAdmin,
        loginAsAdmin,
        loginAsEmployee,
        logout,
        isLoginModalOpen,
        setIsLoginModalOpen
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
