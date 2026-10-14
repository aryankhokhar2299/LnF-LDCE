/**
 * Base API client configuration for LnF LDCE
 */
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getHeaders = (extraHeaders = {}) => {
  const headers = {
    'Content-Type': 'application/json',
    ...extraHeaders,
  };
  const token = localStorage.getItem('lnf_ldce_token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

const handleResponse = async (res) => {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) {
      try {
        localStorage.removeItem('lnf_ldce_token');
        localStorage.removeItem('lnf_ldce_user');
      } catch {}
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('auth:unauthorized'));
      }
    }
    const error = new Error(data.message || `Request failed with status ${res.status}`);
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data;
};

export const apiClient = {
  get: async (endpoint) => {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'GET',
      headers: getHeaders(),
    });
    return handleResponse(res);
  },

  post: async (endpoint, payload) => {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  put: async (endpoint, payload) => {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  delete: async (endpoint) => {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return handleResponse(res);
  },
};

export const authApi = {
  register: (userData) => apiClient.post('/auth/register', userData),
  login: (credentials) => apiClient.post('/auth/login', credentials),
  getMe: () => apiClient.get('/auth/me'),
  getProfile: () => apiClient.get('/auth/profile'),
};

export const userApi = {
  getProfile: () => apiClient.get('/auth/profile'),
};

export const itemsApi = {
  // Found Items
  getFound: (params = {}) => {
    const filteredParams = Object.fromEntries(
      Object.entries(params).filter(
        ([_, v]) => v !== undefined && v !== null && v !== '' && v !== 'All Categories' && v !== 'All Locations' && v !== 'all'
      )
    );
    const qs = new URLSearchParams(filteredParams).toString();
    return apiClient.get(`/found${qs ? `?${qs}` : ''}`);
  },
  getFoundById: (id) => apiClient.get(`/found/${id}`),
  createFound: (data) => apiClient.post('/found', data),
  updateFound: (id, data) => apiClient.put(`/found/${id}`, data),
  deleteFound: (id) => apiClient.delete(`/found/${id}`),

  // Lost Items
  getLost: (params = {}) => {
    const filteredParams = Object.fromEntries(
      Object.entries(params).filter(
        ([_, v]) => v !== undefined && v !== null && v !== '' && v !== 'All Categories' && v !== 'All Locations' && v !== 'all'
      )
    );
    const qs = new URLSearchParams(filteredParams).toString();
    return apiClient.get(`/lost${qs ? `?${qs}` : ''}`);
  },
  getLostById: (id) => apiClient.get(`/lost/${id}`),
  createLost: (data) => apiClient.post('/lost', data),
  updateLost: (id, data) => apiClient.put(`/lost/${id}`, data),
  deleteLost: (id) => apiClient.delete(`/lost/${id}`),

  // Authenticated User's Posts
  getMyPosts: () => apiClient.get('/my-posts'),
  getMyLost: () => apiClient.get('/lost/my'),
  getMyFound: () => apiClient.get('/found/my'),
};

export const matchesApi = {
  getForLost: (id, threshold) => apiClient.get(`/matches/lost/${id}${threshold ? `?threshold=${threshold}` : ''}`),
  getForFound: (id, threshold) => apiClient.get(`/matches/found/${id}${threshold ? `?threshold=${threshold}` : ''}`),
  getAll: () => apiClient.get('/matches'),
};

export const notificationsApi = {
  getAll: () => apiClient.get('/notifications'),
  markAsRead: (id) => apiClient.put(`/notifications/${id}/read`),
  markAllAsRead: () => apiClient.put('/notifications/read-all'),
  delete: (id) => apiClient.delete(`/notifications/${id}`),
  clearAll: () => apiClient.delete('/notifications'),
};

export const returnsApi = {
  initiate: (data) => apiClient.post('/returns/initiate', data),
  confirm: (id, notes = '') => apiClient.post(`/returns/${id}/confirm`, { notes }),
  getById: (id) => apiClient.get(`/returns/${id}`),
  getMyReturns: () => apiClient.get('/returns'),
};

export default apiClient;

