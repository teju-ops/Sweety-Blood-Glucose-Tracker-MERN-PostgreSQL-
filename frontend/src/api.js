const API_URL = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const token = localStorage.getItem('sweety_token');
  const headers = { 'Content-Type': 'application/json' };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }

  if (!res.ok) {
    const error = new Error(data.error || 'Something went wrong. Please try again.');
    error.status = res.status;
    error.code = data.code || null;
    throw error;
  }

  return data;
}

export const api = {
  register: (body) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),

  login: (body) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),

  me: () => request('/auth/me'),

  getReadings: ({ page, limit, date } = {}) => {
    const params = new URLSearchParams();
    if (page !== undefined) params.set('page', String(page));
    if (limit !== undefined) params.set('limit', String(limit));
    if (date) params.set('date', date);
    const query = params.toString();
    return request(`/readings${query ? `?${query}` : ''}`);
  },

  addReading: (body) =>
    request('/readings', { method: 'POST', body: JSON.stringify(body) }),

  updateReading: (id, body) =>
    request(`/readings/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  deleteReading: (id) => request(`/readings/${id}`, { method: 'DELETE' }),

  getReports: (date) => request(`/reports?date=${encodeURIComponent(date)}`),
};
