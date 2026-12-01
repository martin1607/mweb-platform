import { API, api } from './api';
import { useAuth } from '../store/auth';

/** Llama a un endpoint ligero para que, si el token venció, se renueve antes de subir o descargar. */
async function freshToken() {
  await api('/identity/auth/me').catch(() => {});
  return useAuth.getState().accessToken;
}

export const videoUrl = (key) => `${API}/catalog/videos/${key}`;

export async function downloadCertificate(id, code) {
  const token = await freshToken();
  const res = await fetch(`${API}/certificates/${id}/pdf`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('No se pudo descargar el certificado');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `certificado-${code}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export async function uploadVideo(lessonId, file) {
  const token = await freshToken();
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${API}/catalog/lessons/${lessonId}/video`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    /* respuesta sin JSON */
  }
  if (!res.ok) {
    const m = data && data.message;
    throw new Error(Array.isArray(m) ? m.join('. ') : m || 'No se pudo subir el video');
  }
  return data;
}