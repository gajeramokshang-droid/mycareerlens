import {
  enableBrowserStorage,
  handleBrowserRequest,
  isBrowserStorageEnabled,
} from './browserStorage';

const API_BASE = process.env.REACT_APP_API_URL || '/api';

async function fetchAPI(endpoint, options = {}) {
  if (isBrowserStorageEnabled()) {
    return handleBrowserRequest(endpoint, options);
  }

  const url = `${API_BASE}${endpoint}`;

  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
  } catch (error) {
    enableBrowserStorage();
    return handleBrowserRequest(endpoint, options);
  }

  const contentType = response.headers.get('content-type') || '';
  if (
    (endpoint === '/stats' && response.status === 404) ||
    !contentType.includes('application/json')
  ) {
    enableBrowserStorage();
    return handleBrowserRequest(endpoint, options);
  }

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'API Error');
  }

  return data;
}

// Session APIs
export async function createSession(profileData) {
  return fetchAPI('/sessions', {
    method: 'POST',
    body: JSON.stringify(profileData),
  });
}

export async function getSession(sessionId) {
  return fetchAPI(`/sessions/${sessionId}`);
}

export async function updateSession(sessionId, answers, completed = false) {
  return fetchAPI(`/sessions/${sessionId}`, {
    method: 'PUT',
    body: JSON.stringify({ answers, completed }),
  });
}

// Results APIs
export async function getResults(sessionId) {
  return fetchAPI(`/results/${sessionId}`);
}

// Stats API
export async function getStats() {
  return fetchAPI('/stats');
}

export function isUsingBrowserStorage() {
  return isBrowserStorageEnabled();
}

const api = {
  createSession,
  getSession,
  updateSession,
  getResults,
  getStats,
  isUsingBrowserStorage,
};

export default api;