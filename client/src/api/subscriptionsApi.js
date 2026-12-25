const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

const request = async (endpoint, options = {}) => {
  const url = `${API_BASE}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  };

  let response;
  try {
    response = await fetch(url, config);
  } catch {
    throw new Error('Unable to reach the SilentKill API. Make sure the backend server is running.');
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.error || data?.message || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.details = data?.details;
    throw error;
  }

  return data;
};

export const checkHealth = () => request('/health');

export const fetchSubscriptions = (params = {}) => {
  const query = new URLSearchParams();
  if (params.status && params.status !== 'all') query.set('status', params.status);
  if (params.friction && params.friction !== 'all') query.set('friction', params.friction);
  if (params.search && params.search.trim()) query.set('search', params.search.trim());
  if (params.sort) query.set('sort', params.sort);

  const qs = query.toString();
  return request(`/subscriptions${qs ? `?${qs}` : ''}`);
};

export const fetchSummary = () => request('/subscriptions/summary');

export const fetchSubscriptionById = (id) => request(`/subscriptions/${id}`);

export const createSubscription = (payload) =>
  request('/subscriptions', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateSubscription = (id, payload) =>
  request(`/subscriptions/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

export const killSubscription = (id) =>
  request(`/subscriptions/${id}/kill`, {
    method: 'PATCH',
  });

export const deleteSubscription = (id) =>
  request(`/subscriptions/${id}`, {
    method: 'DELETE',
  });
