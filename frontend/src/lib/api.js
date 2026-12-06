export const API_BASE = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api';

export function getToken() {
  return localStorage.getItem('token');
}

export function authHeaders(extra = {}) {
  const token = getToken();
  return {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

export async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: authHeaders(options.headers || {}),
  });
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json().catch(() => null) : await res.text();
  if (!res.ok) {
    const message = (data && data.error) || (data && data.message) || res.statusText || 'Error de solicitud';
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function getSession() {
  return {
    token: localStorage.getItem('token'),
    rol: localStorage.getItem('rol'),
    username: localStorage.getItem('username'),
  };
}

export function setSession({ token, rol, username }) {
  if (token) localStorage.setItem('token', token);
  if (rol) localStorage.setItem('rol', rol);
  if (username) localStorage.setItem('username', username);
}

export function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('rol');
  localStorage.removeItem('username');
}

export function decodeRoleFromToken(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return { rol: payload.rol, username: payload.username };
  } catch {
    return { rol: null, username: null };
  }
}
