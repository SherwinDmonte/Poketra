import api from './api';

export const getStarters = () => api.get('/pokemon/starters');
export const chooseStarter = (starter) =>
  api.post('/pokemon/choose-starter', { starter });
export const getCollection = () => api.get('/pokemon/collection');
export const getPokemonById = (id) => api.get(`/pokemon/${id}`);
export const updatePokemonNickname = (id, nickname) =>
  api.patch(`/pokemon/${id}/nickname`, { nickname });
export const getEvolutionChain = (id) => api.get(`/pokemon/${id}/evolution`);
export const setPokemonFavorite = (id, favorite) =>
  api.patch(`/pokemon/${id}/favorite`, { favorite });
