// Tiny API helper. The backend runs on the same PC (or clinic
// network) on port 4848 - using the page's hostname means the
// app also opens from other PCs/phones on the same Wi-Fi.
const API = `http://${window.location.hostname}:4848`;

let token = localStorage.getItem('dental-token') || '';
export const getToken = () => token;
export const setToken = (t) => {
  token = t || '';
  if (t) localStorage.setItem('dental-token', t);
  else localStorage.removeItem('dental-token');
};

async function call(method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch (_) { /* empty body */ }
  if (!res.ok) {
    const err = new Error((data && data.error) || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  get: (path) => call('GET', path),
  post: (path, body) => call('POST', path, body || {}),
  put: (path, body) => call('PUT', path, body || {}),
  del: (path) => call('DELETE', path),
};

export const money = (n) => `$${(Number(n) || 0).toFixed(2)}`;

export const todayISO = () => {
  const d = new Date();
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
