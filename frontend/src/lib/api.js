import { config } from './config';
import { getIdToken } from './auth';

async function request(method, path, body, { auth = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = await getIdToken();
    if (!token) throw Object.assign(new Error('Debes iniciar sesión'), { code: 'login_required' });
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${config.apiUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `Error ${res.status}`), { code: data.code || (res.status >= 500 ? 'unexpected' : undefined), status: res.status });
  return data;
}

const qs = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
  return s ? `?${s}` : '';
};

export const api = {
  stats: () => request('GET', '/stats'),
  visit: () => request('POST', '/stats/visit'),
  reviews: () => request('GET', '/reviews'),
  addReview: (review) => request('POST', '/reviews', review, { auth: true }),
  volunteers: (filters = {}) => request('GET', `/volunteers${qs(filters)}`),
  volunteer: (id) => request('GET', `/volunteers/${encodeURIComponent(id)}`),
  me: () => request('GET', '/me', null, { auth: true }),
  updateMe: (data) => request('PUT', '/me', data, { auth: true }),
  avatarUpload: (contentType) => request('POST', '/me/avatar', { contentType }, { auth: true }),
  conversations: () => request('GET', '/conversations', null, { auth: true }),
  openConversation: (userId) => request('POST', '/conversations', { userId }, { auth: true }),
  messages: (id, after) => request('GET', `/conversations/${encodeURIComponent(id)}/messages${qs({ after })}`, null, { auth: true }),
  person: (id) => request('GET', `/people/${encodeURIComponent(id)}`, null, { auth: true }),
  signals: (id, after) => request('GET', `/conversations/${encodeURIComponent(id)}/signal${qs({ after })}`, null, { auth: true }),
  signal: (id, data) => request('POST', `/conversations/${encodeURIComponent(id)}/signal`, data, { auth: true }),
  requests: (status) => request('GET', `/admin/requests${qs({ status })}`, null, { auth: true }),
  decide: (id, decision, note) => request('POST', `/admin/requests/${encodeURIComponent(id)}`, { decision, note }, { auth: true }),
  send: (id, text) => request('POST', `/conversations/${encodeURIComponent(id)}/messages`, { text }, { auth: true }),
};
