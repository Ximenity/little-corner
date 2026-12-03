const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

export function getToken() {
  const token = localStorage.getItem('little_corner_token') || localStorage.getItem('petal_token');
  if (token && !localStorage.getItem('little_corner_token')) localStorage.setItem('little_corner_token', token);
  return token;
}

export async function api(path, options = {}) {
  const token = getToken();
  const headers = new Headers(options.headers || {});
  if (token) headers.set('Authorization', `Bearer ${token}`);
  let body = options.body;
  if (body && !(body instanceof FormData) && typeof body !== 'string') {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(body);
  }
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers, body });
  const data = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = Array.isArray(data.detail) ? data.detail.map((item) => item.msg).join(', ') : data.detail;
    const readableMessage = message || `Request failed (${response.status})`;
    window.dispatchEvent(new CustomEvent('littlecorner:error', { detail: readableMessage }));
    throw new Error(readableMessage);
  }
  return data;
}

export function assetUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `http://localhost:8000${path}`;
}
