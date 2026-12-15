const AUTH_TOKEN_KEY = 'classnote_auth_token';

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function getAuthToken() {
  try {
    return window.sessionStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      window.sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      window.sessionStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearAuthToken() {
  setAuthToken('');
}

async function request(url, options = {}) {
  const { skipAuth = false, headers: customHeaders = {}, ...restOptions } = options;
  const headers = { ...customHeaders };
  const token = skipAuth ? '' : getAuthToken();

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, { ...restOptions, headers });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && !skipAuth && token && unauthorizedHandler) {
      clearAuthToken();
      unauthorizedHandler();
    }
    throw new Error(data.error || '요청 처리 중 오류가 발생했습니다.');
  }

  return data;
}

export function fetchAuthStatus() {
  return request('/api/auth/status', { skipAuth: true });
}

export function fetchMe() {
  return request('/api/auth/me');
}

export function registerStudent(payload) {
  return request('/api/auth/register', {
    method: 'POST',
    skipAuth: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function loginStudent(payload) {
  return request('/api/auth/login', {
    method: 'POST',
    skipAuth: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function loginTeacher(payload) {
  return request('/api/auth/teacher/login', {
    method: 'POST',
    skipAuth: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function updateProfile(payload) {
  return request('/api/auth/profile', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function fetchAssignments() {
  return request('/api/assignments');
}

export function createAssignment(payload) {
  return request('/api/assignments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function deleteAssignment(id) {
  return request(`/api/assignments/${id}`, {
    method: 'DELETE',
  });
}

export function fetchSubmissions(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  });
  const qs = query.toString();
  return request(`/api/submissions${qs ? `?${qs}` : ''}`);
}

export function createSubmission({
  assignmentId,
  title,
  summary,
  content,
  externalUrl,
  visibility,
  files = [],
}) {
  const formData = new FormData();
  formData.append('assignmentId', assignmentId);
  formData.append('title', title);
  formData.append('summary', summary || '');
  formData.append('content', content || '');
  formData.append('externalUrl', externalUrl || '');
  formData.append('visibility', visibility || 'public');
  for (const file of files) {
    formData.append('files', file);
  }

  return request('/api/submissions', {
    method: 'POST',
    body: formData,
  });
}

export function updateSubmission(id, payload) {
  return request(`/api/submissions/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function deleteSubmission(id) {
  return request(`/api/submissions/${id}`, {
    method: 'DELETE',
  });
}

export function toggleReaction(id, type) {
  return request(`/api/submissions/${id}/reactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type }),
  });
}

export function addComment(id, payload) {
  return request(`/api/submissions/${id}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}
