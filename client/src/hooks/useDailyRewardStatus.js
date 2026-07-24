import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { useAuth } from '../context/AuthContext';
import { getDailyStatus } from '../services/questService';

const listeners = new Set();
const EMPTY_SNAPSHOT = {
  userId: '',
  status: null,
  loading: false,
  error: '',
  fetchedAt: 0,
};

let snapshot = EMPTY_SNAPSHOT;
let activeRequest = null;
let expiryTimer = null;

const emit = () => {
  for (const listener of listeners) listener();
};

const scheduleExpiry = () => {
  if (expiryTimer) {
    window.clearTimeout(expiryTimer);
    expiryTimer = null;
  }

  const nextClaimAt = snapshot.status?.nextClaimAt;
  if (!nextClaimAt || snapshot.status?.canClaim) return;

  const delay = new Date(nextClaimAt).getTime() - Date.now();
  if (delay <= 0) {
    snapshot = {
      ...snapshot,
      status: { ...snapshot.status, canClaim: true, nextClaimAt: null },
    };
    emit();
    return;
  }

  expiryTimer = window.setTimeout(() => {
    expiryTimer = null;
    if (!snapshot.status?.canClaim) {
      snapshot = {
        ...snapshot,
        status: { ...snapshot.status, canClaim: true, nextClaimAt: null },
      };
      emit();
    }
  }, Math.min(delay + 50, 2147483647));
};

const setSnapshot = (nextSnapshot) => {
  snapshot = nextSnapshot;
  scheduleExpiry();
  emit();
};

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const getSnapshot = () => snapshot;

const activateUser = (userId) => {
  const normalizedUserId = String(userId || '');
  if (snapshot.userId === normalizedUserId) return;

  activeRequest = null;
  setSnapshot({
    ...EMPTY_SNAPSHOT,
    userId: normalizedUserId,
  });
};

async function refreshStatus(userId, { force = false } = {}) {
  const normalizedUserId = String(userId || '');
  if (!normalizedUserId) return null;
  activateUser(normalizedUserId);

  const isFresh =
    snapshot.status &&
    Date.now() - snapshot.fetchedAt < 30000;
  if (!force && isFresh) return snapshot.status;
  if (activeRequest?.userId === normalizedUserId) return activeRequest.promise;

  setSnapshot({ ...snapshot, loading: true, error: '' });
  const promise = getDailyStatus()
    .then(({ data }) => {
      if (snapshot.userId === normalizedUserId) {
        setSnapshot({
          userId: normalizedUserId,
          status: data,
          loading: false,
          error: '',
          fetchedAt: Date.now(),
        });
      }
      return data;
    })
    .catch((error) => {
      if (snapshot.userId === normalizedUserId) {
        setSnapshot({
          ...snapshot,
          loading: false,
          error:
            error.response?.data?.message ||
            'Daily reward status is unavailable.',
        });
      }
      throw error;
    })
    .finally(() => {
      if (activeRequest?.promise === promise) activeRequest = null;
    });

  activeRequest = { userId: normalizedUserId, promise };
  return promise;
}

function publishClaim(userId, claimData) {
  const normalizedUserId = String(userId || '');
  activateUser(normalizedUserId);

  setSnapshot({
    userId: normalizedUserId,
    status: {
      canClaim: false,
      nextClaimAt: claimData.nextClaimAt,
      rewardPreview:
        claimData.rewardPreview || snapshot.status?.rewardPreview || null,
    },
    loading: false,
    error: '',
    fetchedAt: Date.now(),
  });
}

export default function useDailyRewardStatus() {
  const { user } = useAuth();
  const userId = String(user?._id || '');
  const storeSnapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getSnapshot,
  );
  const current =
    storeSnapshot.userId === userId ? storeSnapshot : EMPTY_SNAPSHOT;

  useEffect(() => {
    if (!userId) return;
    refreshStatus(userId).catch(() => {});
  }, [userId]);

  const refresh = useCallback(
    (options) => refreshStatus(userId, options),
    [userId],
  );
  const markClaimed = useCallback(
    (claimData) => publishClaim(userId, claimData),
    [userId],
  );

  return {
    ...current,
    refresh,
    markClaimed,
  };
}
