export const API_BASE_URL = 'http://localhost:8000/api/v1';

// We use a constant institution ID for Phase 1/2 until multi-tenancy UI is built
export const DEFAULT_INSTITUTION_ID = '11111111-1111-1111-1111-111111111111';
export const DEFAULT_BUILDING_ID = '22222222-2222-2222-2222-222222222222';

// Reusable fetch helper
export async function fetchApi(endpoint: string, options: RequestInit = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  const token = localStorage.getItem('token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, { ...options, headers });
  
    if (!response.ok) {
    let errorDetail = response.statusText;
    try {
      const errorData = await response.json();
      if (typeof errorData.detail === 'string') {
        errorDetail = errorData.detail;
      } else if (Array.isArray(errorData.detail)) {
        errorDetail = errorData.detail
          .map((d: any) => (typeof d === 'string' ? d : d.msg || `${d.loc?.join('.')}: ${d.msg}` || JSON.stringify(d)))
          .join(', ');
      } else if (errorData.detail) {
        errorDetail = JSON.stringify(errorData.detail);
      }
    } catch (e) {
      // Ignore JSON parse errors
    }

    throw new Error(`API call failed: ${errorDetail}`);
  }
  
  return response.json();
}

export async function getSuperAdminStats() {
  return fetchApi('/analytics/superadmin/stats');
}

export async function getSuperAdminRecentActivity() {
  return fetchApi('/analytics/superadmin/recent-activity');
}

export async function getAuditLogs() {
  return fetchApi('/analytics/audit-logs');
}

export async function getAdminStats() {
  return fetchApi('/analytics/admin/stats');
}

export async function getAdminRecentActivity() {
  return fetchApi('/analytics/admin/recent-activity');
}

export async function getDepartments() {
  return fetchApi('/departments/');
}

export async function getDepartment(id: string) {
  return fetchApi(`/departments/${id}`);
}

export async function simulateTimetableAction(actionType: string) {
  return fetchApi('/analytics/simulate', {
    method: 'POST',
    body: JSON.stringify({ action: actionType }),
  });
}

// ==========================================
// Faculty Portal Endpoints
// ==========================================

export const getFacultyDashboard = () => fetchApi('/faculty-portal/me/dashboard');
export const getFacultySubjects = () => fetchApi('/faculty-portal/me/subjects');
export const getFacultySections = () => fetchApi('/faculty-portal/me/sections');
export const getFacultySchedule = () => fetchApi('/faculty-portal/me/schedule');
export const getFacultyProfile = () => fetchApi('/faculty-portal/me/profile');
export const updateFacultyProfile = (data: any) => fetchApi('/faculty-portal/me/profile', { method: 'PUT', body: JSON.stringify(data) });
export const getFacultyWorkload = () => fetchApi('/faculty-portal/me/workload');

export async function createDepartment(data: any) {
  return fetchApi('/departments/', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateDepartment(id: string, data: any) {
  return fetchApi(`/departments/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteDepartment(id: string) {
  return fetchApi(`/departments/${id}`, {
    method: 'DELETE',
  });
}

export async function getDepartmentStats(id: string) {
  return fetchApi(`/departments/${id}/stats`);
}

export async function downloadSampleExcel(entity: string) {
  const url = `${API_BASE_URL}/admin/sample_excel?entity=${entity}`;
  const headers: Record<string, string> = {};
  const token = localStorage.getItem('token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, { headers });
  if (!response.ok) {
    throw new Error('Failed to download sample excel');
  }

  const blob = await response.blob();
  const blobUrl = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = `sample_${entity.toLowerCase()}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(blobUrl);
}

