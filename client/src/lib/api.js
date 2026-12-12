async function request(method, path, body) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data;
}

export const api = {
  demoUsers: () => request('GET', '/demo-users'),
  login: (userId) => request('POST', '/login', { userId }),
  meta: () => request('GET', '/meta'),

  checkins: (studentId) => request('GET', `/checkins/${studentId}`),
  addCheckin: (body) => request('POST', '/checkins', body),
  warning: (studentId) => request('GET', `/warning/${studentId}`),

  routingPreview: (studentId, category) =>
    request('GET', `/routing-preview?studentId=${encodeURIComponent(studentId)}&category=${encodeURIComponent(category)}`),
  createCase: (body) => request('POST', '/cases', body),
  helpNow: (studentId) => request('POST', '/help-now', { studentId }),
  casesForStudent: (studentId) => request('GET', `/cases?studentId=${encodeURIComponent(studentId)}`),
  casesForStaff: (userId) => request('GET', `/cases?assignedTo=${encodeURIComponent(userId)}`),
  getCase: (id) => request('GET', `/cases/${id}`),
  caseAction: (id, action, by) => request('PATCH', `/cases/${id}`, { action, by }),
  caseFeedback: (id, feedback) => request('PATCH', `/cases/${id}`, { feedback }),
  simulateEscalation: () => request('POST', '/cases/simulate-escalation'),

  analytics: () => request('GET', '/analytics'),
  resetDemo: () => request('POST', '/demo/reset'),
};
