import CookieManager from '@react-native-cookies/cookies';

function validateApiBase(value) {
  const url = new URL(value);
  if (url.protocol === 'https:') return value.replace(/\/$/, '');
  if (url.protocol !== 'http:') throw new Error('API URL must use HTTP or HTTPS.');
  const host = url.hostname.toLowerCase();
  const privateLan =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '10.0.2.2' ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host);
  if (!privateLan) throw new Error('Public API URLs must use HTTPS.');
  return value.replace(/\/$/, '');
}

export const API_BASE = validateApiBase(
  process.env.EXPO_PUBLIC_API_URL || 'http://10.218.76.235:5000'
);

export class ApiError extends Error {
  constructor(message, status = 0, details = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export function errorText(error) {
  if (!error) return 'Something went wrong.';
  if (Array.isArray(error.details) && error.details.length) {
    return `${error.message}: ${error.details.slice(0, 2).join(' · ')}`;
  }
  return error.message || 'Something went wrong.';
}

async function request(path, options = {}) {
  const { method = 'GET', body, headers = {} } = options;
  let response;
  try {
    response = await fetch(`${API_BASE}/api${path}`, {
      method,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach CampusRide. Check the API URL and connection.', 0);
  }

  const setCookie = response.headers.get('set-cookie');
  if (setCookie) {
    await CookieManager.setFromResponse(API_BASE, setCookie).catch((error) =>
      console.warn('CampusRide cookie persistence failed.', errorText(error))
    );
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  try {
    data = contentType.includes('application/json') ? await response.json() : await response.text();
  } catch {
    data = null;
  }
  if (!response.ok) {
    throw new ApiError(
      data?.message || `Request failed (${response.status})`,
      response.status,
      Array.isArray(data?.details) ? data.details : []
    );
  }
  return data;
}

export async function cookieHeader() {
  const cookies = await CookieManager.get(API_BASE);
  return Object.entries(cookies || {})
    .map(([name, value]) => `${name}=${value?.value ?? value}`)
    .join('; ');
}

export async function clearCookies() {
  await CookieManager.clearAll();
}

export const api = {
  auth: {
    register: (payload) => request('/auth/register', { method: 'POST', body: payload }),
    verifyEmail: (payload) => request('/auth/verify-email', { method: 'POST', body: payload }),
    login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
    logout: () => request('/auth/logout', { method: 'POST' }),
    me: () => request('/auth/me'),
  },
  users: {
    updateProfile: (payload) => request('/users/me', { method: 'PATCH', body: payload }),
    updateVehicle: (payload) => request('/users/me/vehicle', { method: 'PUT', body: payload }),
  },
  rides: {
    search: (params) => {
      const query = new URLSearchParams();
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') query.set(key, value);
      });
      return request(`/rides/search?${query.toString()}`);
    },
    mine: () => request('/rides/mine'),
    create: (payload) => request('/rides', { method: 'POST', body: payload }),
    update: (id, payload) => request(`/rides/${id}`, { method: 'PATCH', body: payload }),
    cancel: (id) => request(`/rides/${id}`, { method: 'DELETE' }),
  },
  bookings: {
    mine: () => request('/bookings/mine'),
    create: (payload) => request('/bookings', { method: 'POST', body: payload }),
    respond: (id, action) =>
      request(`/bookings/${id}/respond`, { method: 'PATCH', body: { action } }),
    start: (id, otp) => request(`/bookings/${id}/start`, { method: 'PATCH', body: { otp } }),
    complete: (id) => request(`/bookings/${id}/complete`, { method: 'PATCH' }),
    pay: (id, payload) => request(`/bookings/${id}/pay`, { method: 'PATCH', body: payload }),
  },
  safety: {
    sos: (payload) => request('/safety/sos', { method: 'POST', body: payload }),
  },
  reviews: {
    create: (payload) => request('/reviews', { method: 'POST', body: payload }),
  },
  ai: {
    chat: (message) => request('/ai/chat', { method: 'POST', body: { message } }),
  },
  admin: {
    pendingRiders: () => request('/admin/riders/pending'),
    verifyRider: (id, verificationStatus) =>
      request(`/admin/riders/${id}/verification`, {
        method: 'PATCH',
        body: { verificationStatus },
      }),
    pendingSettlements: () => request('/admin/bookings/pending-settlement'),
  },
};
