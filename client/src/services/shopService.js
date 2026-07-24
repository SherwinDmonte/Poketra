import api from './api';

export const getInventory = () => api.get('/inventory');
export const usePotion = (pokemonId, potionType) =>
  api.post('/inventory/use-potion', { pokemonId, potionType });
export const useRareCandy = (pokemonId) =>
  api.post('/inventory/use-rarecandy', { pokemonId });

export const getShopItems = () => api.get('/shop');
export const buyItem = (itemKey, quantity) =>
  api.post('/shop/buy', { itemKey, quantity });
