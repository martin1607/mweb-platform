import { useAuth } from '../store/auth';

export const API = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

let refreshing = null;

async function refresh() {
  const { refreshToken, setSession, clear } = useAuth.getState();
  if (!refreshToken) throw new Error('Sin sesión');
  const res = await fetch(`${API}/identity/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  if (!res.ok) {
    clear();
    throw new Error('Sesión expirada');
  }
  const data = await res.json();
  setSession(data);
  return data.accessToken;
}

export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const run = async (token) => {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    try {
      return await fetch(`${API}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new Error('No se pudo conectar con el servidor. ¿Está encendido el gateway?');
    }
  };

  let token = auth ? useAuth.getState().accessToken : null;
  let res = await run(token);

  // Token vencido: se renueva una sola vez y se reintenta
  if (res.status === 401 && auth && useAuth.getState().refreshToken) {
    try {
      refreshing ??= refresh().finally(() => {
        refreshing = null;
      });
      token = await refreshing;
      res = await run(token);
    } catch {
      /* se devuelve el 401 original */
    }
  }

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const m = data && data.message;
    const msg = Array.isArray(m) ? m.join('. ') : m || 'Algo salió mal';
    throw Object.assign(new Error(msg), { status: res.status });
  }
  return data;
}