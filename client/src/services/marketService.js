import api from './api';

export const getListings = () => api.get('/marketplace');
export const getMyListings = () => api.get('/marketplace/my-listings');
export const listPokemon = (pokemonId, price) =>
  api.post('/marketplace/list', { pokemonId, price });
export const removeListing = (listingId) =>
  api.delete(`/marketplace/${listingId}`);
export const buyFromMarket = (listingId) =>
  api.post(`/marketplace/${listingId}/buy`);

export const getLeaderboard = (sort) =>
  api.get(`/leaderboard${sort ? `?sort=${sort}` : ''}`);
