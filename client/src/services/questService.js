import api from './api';

export const getQuests = () => api.get('/quests');
export const claimQuest = (questId) => api.post(`/quests/${questId}/claim`);
export const getDailyStatus = () => api.get('/rewards/daily-status');
export const claimDailyReward = () => api.post('/rewards/daily');
