import {
  Coins,
  Gift,
  Menu,
  Music2,
  Sparkles,
  UserRound,
  VolumeX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import useDailyRewardStatus from '../hooks/useDailyRewardStatus';
import useUI from '../hooks/useUI';
import GameLogo from './GameLogo';

const AVATARS = {
  trainer1: '🧑',
  trainer2: '👩',
  trainer3: '🧒',
  trainer4: '👨',
  trainer5: '👧',
  trainer6: '🧙',
};

const formatRemaining = (date) => {
  const diff = new Date(date).getTime() - Date.now();
  if (diff <= 0) return 'Ready';
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  return `${hours}h ${minutes}m`;
};

export default function TopHud() {
  const { user } = useAuth();
  const {
    sidebarOpen,
    sidebarCollapsed,
    setSidebarOpen,
    audioEnabled,
    toggleAudio,
    effectsEnabled,
    setEffectsEnabled,
    notify,
  } = useUI();
  const { status: daily, error: dailyError } = useDailyRewardStatus();
  const [, forceTick] = useState(0);

  useEffect(() => {
    if (!daily || daily.canClaim) return undefined;
    const timer = window.setInterval(() => forceTick((tick) => tick + 1), 60000);
    return () => window.clearInterval(timer);
  }, [daily]);

  const xp = user.trainerXP % 100;
  const dailyLabel = dailyError
    ? 'Rewards unavailable'
    : daily?.canClaim
    ? 'Daily ready'
    : daily?.nextClaimAt
      ? formatRemaining(daily.nextClaimAt)
      : 'Syncing';

  return (
    <header
      className={`fixed left-0 right-0 top-0 z-40 flex h-[var(--hud-height)] items-center border-b border-white/7 bg-[#070c16]/82 px-3 shadow-[0_10px_40px_rgba(0,0,0,.2)] backdrop-blur-2xl transition-[padding] duration-300 sm:px-5 lg:left-auto ${
        sidebarCollapsed ? 'lg:w-[calc(100%-5rem)]' : 'lg:w-[calc(100%-var(--sidebar-width))]'
      }`}
    >
      <button
        type="button"
        onClick={() => setSidebarOpen(true)}
        className="icon-button mr-3 lg:hidden"
        aria-label="Open navigation"
        aria-controls="mobile-game-navigation"
        aria-expanded={sidebarOpen}
      >
        <Menu size={19} />
      </button>

      <GameLogo compact className="mr-2 lg:hidden" priority />

      <Link to="/profile" className="group hidden min-w-0 items-center gap-3 sm:flex">
        <div className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cyan/25 bg-gradient-to-br from-ocean/25 to-violet/20 text-xl shadow-[0_0_20px_rgba(35,230,255,.1)]">
          {AVATARS[user.avatar] || '🧑'}
        </div>
        <div className="hidden min-w-0 sm:block">
          <div className="flex items-center gap-2">
            <p className="truncate font-display text-xs font-bold text-white">{user.username}</p>
            <span className="font-ui text-[9px] font-bold uppercase tracking-wide text-cyan">
              Lv {user.trainerLevel}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <div className="progress-track w-24 !h-1">
              <div className="progress-fill" style={{ width: `${xp}%` }} />
            </div>
            <span className="text-[8px] text-text-muted">{xp}/100</span>
          </div>
        </div>
      </Link>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <Link
          to="/quests"
          className={`hidden items-center gap-2 rounded-xl border px-3 py-2 transition md:flex ${
            daily?.canClaim
              ? 'border-gold/30 bg-gold/10 text-gold shadow-[0_0_20px_rgba(248,191,75,.08)]'
              : 'border-white/8 bg-white/[0.025] text-text-muted'
          }`}
        >
          <Sparkles size={14} />
          <span className="font-ui text-[10px] font-bold uppercase tracking-wider">{dailyLabel}</span>
        </Link>

        <div className="flex items-center gap-1 rounded-xl border border-gold/15 bg-gold/[0.055] px-2.5 py-2 text-gold">
          <Coins size={15} />
          <span className="font-display text-xs font-bold tabular-nums">{user.coins}</span>
        </div>

        <button
          type="button"
          className={`icon-button hidden sm:inline-flex ${audioEnabled ? '!text-cyan' : ''}`}
          onClick={async () => {
            const result = await toggleAudio();
            if (!result.supported) {
              notify({
                type: 'error',
                title: 'Audio unavailable',
                message: 'This browser does not provide Web Audio support.',
              });
            } else if (!result.enabled && !audioEnabled) {
              notify({
                type: 'error',
                title: 'Audio permission blocked',
                message: 'Allow sound for this site in your browser, then try again.',
              });
            }
          }}
          aria-label={audioEnabled ? 'Mute interface sounds' : 'Enable interface sounds'}
          title={audioEnabled ? 'Mute sound' : 'Enable sound'}
        >
          {audioEnabled ? <Music2 size={17} /> : <VolumeX size={17} />}
        </button>

        <button
          type="button"
          className={`icon-button hidden sm:inline-flex ${effectsEnabled ? '!text-violet' : ''}`}
          onClick={() => setEffectsEnabled((enabled) => !enabled)}
          aria-label={effectsEnabled ? 'Reduce visual effects' : 'Enable visual effects'}
          title="Visual effects"
        >
          <Sparkles size={17} />
        </button>

        <Link
          to="/quests"
          className={`icon-button relative md:hidden ${
            daily?.canClaim ? '!text-gold' : ''
          }`}
          aria-label={daily?.canClaim ? 'Daily reward ready' : dailyLabel}
        >
          <Gift size={17} />
          {daily?.canClaim && (
            <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-gold shadow-[0_0_8px_#f8bf4b]" />
          )}
        </Link>

        <Link
          to="/profile"
          className="icon-button hidden xl:inline-flex"
          aria-label="Open trainer profile"
          title="Trainer profile"
        >
          <UserRound size={16} />
        </Link>
      </div>
    </header>
  );
}
