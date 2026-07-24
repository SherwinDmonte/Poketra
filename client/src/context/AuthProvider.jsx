import { useCallback, useEffect, useRef, useState } from 'react';
import { getMe } from '../services/authService';
import { AuthContext } from './AuthContext';

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const loadRequestId = useRef(0);

  const loadUser = useCallback(async () => {
    const requestId = ++loadRequestId.current;
    const token = localStorage.getItem('poketra_token');
    if (!token) {
      setUser(null);
      setSessionError('');
      setLoading(false);
      return null;
    }

    setLoading(true);
    setSessionError('');

    try {
      const { data } = await getMe();
      if (requestId !== loadRequestId.current) return data;
      setUser(data);
      setSessionError('');
      return data;
    } catch (error) {
      if (requestId !== loadRequestId.current) return null;
      const status = error.response?.status;

      if (status === 401 || status === 403) {
        localStorage.removeItem('poketra_token');
        setUser(null);
        return null;
      }

      setSessionError(
        error.response?.data?.message ||
          'The trainer network could not verify your saved session. Your credentials have been preserved.',
      );
      return null;
    } finally {
      if (requestId === loadRequestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = (token, userData) => {
    loadRequestId.current += 1;
    localStorage.setItem('poketra_token', token);
    setUser(userData);
    setSessionError('');
  };

  const logout = () => {
    loadRequestId.current += 1;
    localStorage.removeItem('poketra_token');
    setUser(null);
    setSessionError('');
    setLoading(false);
  };

  const updateUser = useCallback((updates) => {
    setUser((current) => {
      if (!current) return current;

      const patch = typeof updates === 'function' ? updates(current) : updates;
      if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return current;

      return { ...current, ...patch };
    });
  }, []);

  const refreshUser = useCallback(async () => {
    const { data } = await getMe();
    setUser(data);
    return data;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionError,
        login,
        logout,
        refreshUser,
        retrySession: loadUser,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
