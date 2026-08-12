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
      errorDetail = errorData.detail || errorDetail;
    } catch (e) {
      // Ignore JSON parse errors
    }
    throw new Error(`API call failed: ${errorDetail}`);
  }
  
  return response.json();
}
