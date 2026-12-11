/**
 * Centralized API client for CirculateX MERN Backend.
 * Handles auth headers, silent JWT refresh, and uniform error normalization.
 */

export const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || 'http://localhost:5000';
export const API_BASE = import.meta.env.VITE_API_URL || `${API_ORIGIN}/api`;

const getToken = () => localStorage.getItem('token') || '';

let refreshPromise = null;

async function tryRefreshToken() {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) return null;
      const data = await res.json();
      const newToken = data?.data?.accessToken;
      if (newToken) {
        localStorage.setItem('token', newToken);
        return newToken;
      }
      return null;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

async function request(path, { method = 'GET', body, headers = {}, isFormData = false, retry = true } = {}) {
  const token = getToken();
  const finalHeaders = { ...headers };

  if (!isFormData) {
    finalHeaders['Content-Type'] = 'application/json';
  }
  if (token) {
    finalHeaders.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: finalHeaders,
    credentials: 'include',
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  if (res.status === 401 && retry && !path.startsWith('/auth/')) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      return request(path, { method, body, headers, isFormData, retry: false });
    }
    localStorage.removeItem('token');
    localStorage.removeItem('cx_user');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data.errorCode;
    throw err;
  }

  return data;
}

export const authApi = {
  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  verifyOtp: (payload) => request('/auth/verify-otp', { method: 'POST', body: payload }),
  me: () => request('/auth/me'),
  updateProfile: (payload) => request('/auth/profile', { method: 'PATCH', body: payload }),
  logout: () => request('/auth/logout', { method: 'POST' }),
};

export const listingsApi = {
  getAll: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, v);
    });
    const query = qs.toString();
    return request(`/listings${query ? `?${query}` : ''}`);
  },
  getMy: () => request('/listings/my'),
  getOne: (id) => request(`/listings/${id}`),
  create: (payload) => request('/listings', { method: 'POST', body: payload }),
  update: (id, payload) => request(`/listings/${id}`, { method: 'PATCH', body: payload }),
  remove: (id) => request(`/listings/${id}`, { method: 'DELETE' }),
};

export const requestsApi = {
  create: (payload) => request('/requests', { method: 'POST', body: payload }),
  getOutgoing: () => request('/requests/outgoing'),
  getIncoming: () => request('/requests/incoming'),
  approve: (id) => request(`/requests/${id}/approve`, { method: 'PATCH' }),
  reject: (id) => request(`/requests/${id}/reject`, { method: 'PATCH' }),
  cancel: (id, reason) => request(`/requests/${id}/cancel`, { method: 'PATCH', body: { reason } }),
};

export const paymentsApi = {
  checkout: (payload) => request('/payments/checkout', { method: 'POST', body: payload }),
  getHistory: () => request('/payments/history'),
  getSummary: () => request('/payments/summary'),
  getOne: (id) => request(`/payments/${id}`),
};

export const escrowApi = {
  release: (requestId) => request('/escrow/release', { method: 'POST', body: { requestId } }),
  claim: (payload) => request('/escrow/claim', { method: 'POST', body: payload }),
  settle: (payload) => request('/escrow/settle', { method: 'POST', body: payload }),
  getMy: () => request('/escrow/my'),
};

export const messagesApi = {
  getHistory: (requestId) => request(`/messages/${requestId}`),
  send: (requestId, text) => request(`/messages/${requestId}`, { method: 'POST', body: { text } }),
  markRead: (requestId) => request(`/messages/${requestId}/read`, { method: 'PUT' }),
};

export const reviewsApi = {
  create: (payload) => request('/reviews', { method: 'POST', body: payload }),
  getListingReviews: (listingId) => request(`/reviews/listing/${listingId}`),
};

export const uploadApi = {
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return request('/upload/image', { method: 'POST', body: formData, isFormData: true });
  },
};

export const agentApi = {
  chat: (message) => request('/agent/chat', { method: 'POST', body: { message } }),
  triageDispute: (requestId) => request('/agent/triage-dispute', { method: 'POST', body: { requestId } }),
};
