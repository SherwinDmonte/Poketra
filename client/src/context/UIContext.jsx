import { useCallback, useEffect, useMemo, useState } from 'react';
import { isAudioSupported, playTone, unlockAudio } from '../utils/sound';
import UIContextValue from './UIContextValue';

const getStoredBoolean = (key, fallback) => {
  const value = localStorage.getItem(key);
  return value === null ? fallback : value === 'true';
};

export function UIProvider({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => getStoredBoolean('poketra_sidebar_collapsed', false),
  );
  const [audioEnabled, setAudioEnabled] = useState(
    () => getStoredBoolean('poketra_audio_enabled', false),
  );
  const [effectsEnabled, setEffectsEnabled] = useState(
    () => getStoredBoolean('poketra_effects_enabled', true),
  );
  const [volume, setVolume] = useState(
    () => {
      const stored = Number(localStorage.getItem('poketra_volume') || 55);
      return Number.isFinite(stored) ? Math.max(0, Math.min(stored, 100)) : 55;
    },
  );
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    localStorage.setItem('poketra_sidebar_collapsed', sidebarCollapsed);
  }, [sidebarCollapsed]);

  useEffect(() => {
    localStorage.setItem('poketra_audio_enabled', audioEnabled);
  }, [audioEnabled]);

  useEffect(() => {
    localStorage.setItem('poketra_effects_enabled', effectsEnabled);
  }, [effectsEnabled]);

  useEffect(() => {
    localStorage.setItem('poketra_volume', volume);
  }, [volume]);

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback(
    ({ type = 'info', title, message, duration = 4200 }) => {
      const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      setToasts((current) => [...current.slice(-3), { id, type, title, message }]);
      window.setTimeout(() => dismissToast(id), duration);
      if (audioEnabled) {
        void playTone(type === 'info' ? 'click' : type, volume / 100);
      }
      return id;
    },
    [audioEnabled, dismissToast, volume],
  );

  const sound = useCallback(
    (type = 'click') => {
      if (audioEnabled) void playTone(type, volume / 100);
    },
    [audioEnabled, volume],
  );

  const previewSound = useCallback(
    (type = 'click', volumeOverride = volume) =>
      playTone(type, Math.max(0, Math.min(Number(volumeOverride) || 0, 100)) / 100),
    [volume],
  );

  const toggleAudio = useCallback(async () => {
    if (audioEnabled) {
      setAudioEnabled(false);
      return { enabled: false, supported: true };
    }

    const supported = isAudioSupported();
    const unlocked = supported && (await unlockAudio());
    if (!unlocked) {
      setAudioEnabled(false);
      return { enabled: false, supported };
    }

    setAudioEnabled(true);
    await playTone('success', volume / 100);
    return { enabled: true, supported: true };
  }, [audioEnabled, volume]);

  const value = useMemo(
    () => ({
      sidebarOpen,
      setSidebarOpen,
      sidebarCollapsed,
      setSidebarCollapsed,
      audioEnabled,
      setAudioEnabled,
      effectsEnabled,
      setEffectsEnabled,
      volume,
      setVolume,
      toggleAudio,
      previewSound,
      toasts,
      notify,
      dismissToast,
      sound,
    }),
    [
      sidebarOpen,
      sidebarCollapsed,
      audioEnabled,
      effectsEnabled,
      volume,
      toggleAudio,
      previewSound,
      toasts,
      notify,
      dismissToast,
      sound,
    ],
  );

  return <UIContextValue.Provider value={value}>{children}</UIContextValue.Provider>;
}
