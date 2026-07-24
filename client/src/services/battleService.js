import api from './api';

export const startBattle = (pokemonId) =>
  api.post('/battle/start', { pokemonId });
export const getActiveBattle = () => api.get('/battle/active');
export const executeTurn = (battleId, revision, moveIndex) =>
  api.post('/battle/turn', { battleId, revision, moveIndex });
export const fleeBattle = (battleId, revision) =>
  api.post('/battle/flee', { battleId, revision });
export const getBattleHistory = () => api.get('/battle/history');
