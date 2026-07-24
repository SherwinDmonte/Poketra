import api from './api';

const SESSION_KEY = 'poketra_wild_session';
let fallbackSessionId = '';

function createSessionId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `tab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}_${Math.random()
    .toString(36)
    .slice(2)}`;
}

function getSessionId() {
  try {
    const stored = sessionStorage.getItem(SESSION_KEY);
    if (stored) return stored;

    const created = createSessionId();
    sessionStorage.setItem(SESSION_KEY, created);
    return created;
  } catch {
    if (!fallbackSessionId) fallbackSessionId = createSessionId();
    return fallbackSessionId;
  }
}

const sessionConfig = () => ({
  headers: { 'X-Poketra-Session': getSessionId() },
});

export const getActiveEncounter = () => api.get('/wild/active', sessionConfig());
export const getEncounter = () => api.get('/wild/encounter', sessionConfig());
export const catchPokemon = (encounterId, ballType) =>
  api.post('/wild/catch', { encounterId, ballType }, sessionConfig());
export const runFromEncounter = (encounterId) =>
  api.post('/wild/run', { encounterId }, sessionConfig());
export const weakenPokemon = (encounterId) =>
  api.post('/wild/weaken', { encounterId }, sessionConfig());
