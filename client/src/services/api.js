import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('poketra_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Expired protected sessions should return to login. Credential failures are
// expected form responses and must remain on the page so the form can explain
// what went wrong.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestPath = String(error.config?.url || '').split('?')[0];
    const isCredentialRequest =
      requestPath.endsWith('/auth/login') || requestPath.endsWith('/auth/register');

    if (error.response?.status === 401 && !isCredentialRequest) {
      localStorage.removeItem('poketra_token');
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
