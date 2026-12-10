import { calculateCareers, calculateProfile } from '../utils/careerEngine';

const MODE_KEY = 'careerlens_browser_storage_mode';
const SESSIONS_KEY = 'careerlens_browser_sessions';
const STATS_KEY = 'careerlens_browser_stats';

let browserStorageEnabled = localStorage.getItem(MODE_KEY) === 'true';

function readSessions() {
  const saved = localStorage.getItem(SESSIONS_KEY);
  if (saved === null) return {};

  const sessions = JSON.parse(saved);
  if (!sessions || typeof sessions !== 'object' || Array.isArray(sessions)) {
    throw new Error("Saved browser sessions are invalid. Clear this site's saved data to continue.");
  }

  Object.entries(sessions).forEach(([sessionId, session]) => {
    if (
      !session ||
      session.sessionId !== sessionId ||
      !session.answers ||
      typeof session.answers !== 'object' ||
      Array.isArray(session.answers)
    ) {
      throw new Error("Saved browser session data is invalid. Clear this site's saved data to continue.");
    }
  });

  return sessions;
}

function writeSessions(sessions) {
  localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
}

function readStats() {
  const saved = localStorage.getItem(STATS_KEY);
  if (saved === null) return { visits: 0, completions: 0 };

  const stats = JSON.parse(saved);
  if (
    !stats ||
    !Number.isFinite(stats.visits) ||
    !Number.isFinite(stats.completions) ||
    stats.visits < 0 ||
    stats.completions < 0
  ) {
    throw new Error("Saved browser statistics are invalid. Clear this site's saved data to continue.");
  }

  return stats;
}

function getSession(sessions, sessionId) {
  const session = Object.prototype.hasOwnProperty.call(sessions, sessionId)
    ? sessions[sessionId]
    : null;
  if (!session) throw new Error('Session not found in this browser.');
  return session;
}

function calculateLocalResults(session) {
  const calculatedProfile = calculateProfile(session.answers);
  const profile = {
    ...calculatedProfile,
    hollandCodes: calculatedProfile.scores,
    personality: {
      openness: calculatedProfile.openness,
      conscientiousness: calculatedProfile.conscientiousness,
      extraversion: calculatedProfile.extraversion,
      agreeableness: calculatedProfile.agreeableness,
      emotionalStability: calculatedProfile.emotionalStability,
    },
    totalAnswered: Object.keys(session.answers).length,
    unsureCount: Object.values(session.answers).filter(value => value === 'unknown').length,
    name: session.name,
    group: session.group,
  };
  const careers = calculateCareers(calculatedProfile, session.group)
    .map(career => ({ ...career, careerId: career.id }));

  return { profile, result: { careers } };
}

export function enableBrowserStorage() {
  browserStorageEnabled = true;
  localStorage.setItem(MODE_KEY, 'true');
}

export function isBrowserStorageEnabled() {
  return browserStorageEnabled;
}

export function handleBrowserRequest(endpoint, options = {}) {
  const method = options.method || 'GET';
  const body = options.body ? JSON.parse(options.body) : {};
  const sessions = readSessions();

  if (endpoint === '/stats' && method === 'GET') {
    const stats = readStats();
    stats.visits += 1;
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
    return { success: true, stats };
  }

  if (endpoint === '/sessions' && method === 'POST') {
    const sessionId = `local_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    const session = {
      ...body,
      sessionId,
      answers: {},
      status: 'in_progress',
      startedAt: new Date().toISOString(),
    };
    sessions[sessionId] = session;
    writeSessions(sessions);
    return { success: true, session };
  }

  const sessionMatch = endpoint.match(/^\/sessions\/([^/]+)$/);
  if (sessionMatch && method === 'GET') {
    return { success: true, session: getSession(sessions, decodeURIComponent(sessionMatch[1])) };
  }

  if (sessionMatch && method === 'PUT') {
    const sessionId = decodeURIComponent(sessionMatch[1]);
    const session = getSession(sessions, sessionId);
    const wasCompleted = session.status === 'completed';

    if (body.answers && typeof body.answers === 'object' && !Array.isArray(body.answers)) {
      session.answers = body.answers;
    }
    if (body.completed) {
      session.status = 'completed';
      session.completedAt = new Date().toISOString();
      const { profile, result } = calculateLocalResults(session);
      session.profile = profile;
      session.result = result;

      if (!wasCompleted) {
        const stats = readStats();
        stats.completions += 1;
        localStorage.setItem(STATS_KEY, JSON.stringify(stats));
      }
    }

    sessions[sessionId] = session;
    writeSessions(sessions);
    return { success: true, session };
  }

  const resultsMatch = endpoint.match(/^\/results\/([^/]+)$/);
  if (resultsMatch && method === 'GET') {
    const session = getSession(sessions, decodeURIComponent(resultsMatch[1]));
    if (!session.result || !session.profile) throw new Error('Results are not available yet.');
    return { success: true, profile: session.profile, result: session.result };
  }

  throw new Error(`Unsupported browser-only request: ${method} ${endpoint}`);
}
