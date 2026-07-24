import { motion } from 'framer-motion';
import {
  CalendarDays,
  Check,
  Crown,
  Edit3,
  Medal,
  Shield,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import GameModal from '../components/GameModal';
import LoadingScreen from '../components/LoadingScreen';
import PageHeader from '../components/PageHeader';
import PageTransition from '../components/PageTransition';
import PokemonImage from '../components/PokemonImage';
import TypeBadge from '../components/TypeBadge';
import { useAuth } from '../context/AuthContext';
import useUI from '../hooks/useUI';
import { getBattleHistory } from '../services/battleService';
import { updateAvatar } from '../services/authService';
import { getLeaderboard } from '../services/marketService';
import { getCollection } from '../services/pokemonService';

const AVATARS = [
  { key: 'trainer1', icon: '🧑', title: 'Vanguard' },
  { key: 'trainer2', icon: '👩', title: 'Pathfinder' },
  { key: 'trainer3', icon: '🧒', title: 'Prodigy' },
  { key: 'trainer4', icon: '👨', title: 'Warden' },
  { key: 'trainer5', icon: '👧', title: 'Scout' },
  { key: 'trainer6', icon: '🧙', title: 'Arcanist' },
];

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { notify, sound } = useUI();
  const [collection, setCollection] = useState(null);
  const [history, setHistory] = useState(null);
  const [rank, setRank] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resourceErrors, setResourceErrors] = useState({});
  const [avatarModal, setAvatarModal] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState(user.avatar);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const avatarRefs = useRef([]);

  const load = useCallback(async () => {
    setLoading(true);
    setResourceErrors({});
    const [collectionResult, historyResult, leaderboardResult] = await Promise.allSettled([
      getCollection(),
      getBattleHistory(),
      getLeaderboard('xp'),
    ]);
    const nextErrors = {};
    if (collectionResult.status === 'fulfilled') {
      setCollection(collectionResult.value.data);
    } else {
      setCollection(null);
      nextErrors.collection =
        collectionResult.reason?.response?.data?.message ||
        'Collection data is unavailable.';
    }
    if (historyResult.status === 'fulfilled') {
      setHistory(historyResult.value.data);
    } else {
      setHistory(null);
      nextErrors.history =
        historyResult.reason?.response?.data?.message ||
        'Battle history is unavailable.';
    }
    if (leaderboardResult.status === 'fulfilled') {
      setRank(leaderboardResult.value.data.currentUserRank);
    } else {
      setRank(null);
      nextErrors.rank =
        leaderboardResult.reason?.response?.data?.message ||
        'Leaderboard rank is unavailable.';
    }
    setResourceErrors(nextErrors);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAvatar = async () => {
    setSavingAvatar(true);
    try {
      const { data } = await updateAvatar(selectedAvatar);
      updateUser({ avatar: data.avatar });
      setAvatarModal(false);
      sound('success');
      notify({
        type: 'success',
        title: 'Trainer signal updated',
        message: 'Your new avatar is now visible across the network.',
      });
    } catch (error) {
      sound('error');
      notify({
        type: 'error',
        title: 'Avatar update failed',
        message: error.response?.data?.message || 'Could not update your trainer signal.',
      });
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleAvatarKeyDown = (event, index) => {
    let nextIndex;

    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = index + 1;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = index - 1;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = AVATARS.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    const normalizedIndex = (nextIndex + AVATARS.length) % AVATARS.length;
    setSelectedAvatar(AVATARS[normalizedIndex].key);
    avatarRefs.current[normalizedIndex]?.focus();
    sound('click');
  };

  const collectionList = collection || [];
  const historyList = history || [];
  const starter =
    collectionList.find((pokemon) => pokemon.isStarter) || collectionList[0];
  const savedFavorite = collectionList.find((pokemon) => pokemon.favorite);
  const favoritePokemon = savedFavorite || starter;
  const featuredCompanionLabel = savedFavorite
    ? 'Favorite companion'
    : favoritePokemon?.isStarter
      ? 'Starter companion'
      : 'Featured companion';
  const uniqueSpecies = new Set(collectionList.map((pokemon) => pokemon.pokedexId)).size;
  const collectionProgress = Math.min(100, uniqueSpecies / 386 * 100);
  const winRate =
    user.battleWins + user.battleLosses > 0
      ? Math.round(user.battleWins / (user.battleWins + user.battleLosses) * 100)
      : 0;
  const joined = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : 'Unknown';

  const badges = useMemo(
    () => [
      {
        title: 'First Bond',
        description: 'Chose a starter companion',
        icon: Shield,
        earned: Boolean(starter),
        available: !resourceErrors.collection,
        color: 'text-cyan',
      },
      {
        title: 'Arena Initiate',
        description: 'Won a trainer battle',
        icon: Swords,
        earned: user.battleWins >= 1,
        available: true,
        color: 'text-ember',
      },
      {
        title: 'Veteran Signal',
        description: 'Reached trainer level 10',
        icon: Trophy,
        earned: user.trainerLevel >= 10,
        available: true,
        color: 'text-gold',
      },
      {
        title: 'Vault Keeper',
        description: 'Collected 25 companions',
        icon: Crown,
        earned: collectionList.length >= 25,
        available: !resourceErrors.collection,
        color: 'text-violet',
      },
    ],
    [collectionList.length, resourceErrors.collection, starter, user.battleWins, user.trainerLevel],
  );

  if (loading) return <LoadingScreen label="Loading trainer dossier" />;

  const avatar = AVATARS.find((item) => item.key === user.avatar) || AVATARS[0];

  return (
    <PageTransition className="page-shell">
      <PageHeader
        eyebrow="Trainer dossier"
        title="Profile & Legacy"
        description="Your identity, field record, bonded roster, and achievements across the Poketra network."
        actions={
          <button
            type="button"
            className="game-button game-button-secondary"
            onClick={() => {
              setSelectedAvatar(user.avatar);
              setAvatarModal(true);
            }}
          >
            <Edit3 size={16} />
            Edit avatar
          </button>
        }
      />

      {Object.keys(resourceErrors).length > 0 && (
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-gold/20 bg-gold/[0.06] px-4 py-3 text-sm text-gold sm:flex-row sm:items-center sm:justify-between">
          <span>
            Some dossier records are unavailable:{' '}
            {Object.keys(resourceErrors).join(', ')}.
          </span>
          <button
            type="button"
            onClick={load}
            className="shrink-0 font-ui text-xs font-bold uppercase tracking-wide"
          >
            Retry records
          </button>
        </div>
      )}

      <section className="relative mb-5 overflow-hidden rounded-3xl border border-cyan/15 bg-gradient-to-r from-[#101b2e] via-[#111827] to-[#151327] p-6 shadow-[0_25px_80px_rgba(0,0,0,.3)] sm:p-8">
        <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(80,150,210,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(80,150,210,.08)_1px,transparent_1px)] [background-size:42px_42px]" />
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet/15 blur-[80px]" />
        <div className="relative z-10 flex flex-col items-center gap-7 md:flex-row">
          <div className="relative">
            <motion.div
              animate={{ boxShadow: ['0 0 25px rgba(35,230,255,.1)', '0 0 55px rgba(35,230,255,.2)', '0 0 25px rgba(35,230,255,.1)'] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="grid h-36 w-36 place-items-center rounded-[2rem] border border-cyan/30 bg-gradient-to-br from-ocean/20 to-violet/20 text-7xl"
            >
              {avatar.icon}
            </motion.div>
          </div>
          <div className="flex-1 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center gap-3 md:justify-start">
              <h1 className="font-display text-3xl font-bold">{user.username}</h1>
              <span className="rounded-full border border-cyan/20 bg-cyan/10 px-3 py-1 font-ui text-[10px] font-bold uppercase tracking-wider text-cyan">
                {avatar.title}
              </span>
            </div>
            <p className="mt-2 text-sm text-text-muted">{user.email}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-5 text-sm md:justify-start">
              <span className="flex items-center gap-2 text-text-muted">
                <CalendarDays size={15} className="text-cyan" /> Joined {joined}
              </span>
              <span className="flex items-center gap-2 text-text-muted">
                <Medal size={15} className="text-gold" /> XP rank{' '}
                {resourceErrors.rank ? 'unavailable' : `#${rank}`}
              </span>
            </div>
            <div className="mt-6 max-w-xl">
              <div className="mb-2 flex justify-between">
                <span className="hud-label">Trainer Level {user.trainerLevel}</span>
                <span className="font-display text-xs font-bold text-cyan">{user.trainerXP % 100}/100 XP</span>
              </div>
              <div className="progress-track !h-2">
                <div className="progress-fill" style={{ width: `${user.trainerXP % 100}%` }} />
              </div>
            </div>
          </div>
          <div className="grid w-full grid-cols-2 gap-2 md:w-auto">
            <ProfileStat label="Total XP" value={user.trainerXP.toLocaleString()} color="text-cyan" />
            <ProfileStat label="Win rate" value={`${winRate}%`} color="text-leaf" />
            <ProfileStat
              label="Companions"
              value={resourceErrors.collection ? '—' : collectionList.length}
              color="text-violet"
            />
            <ProfileStat label="Arena wins" value={user.battleWins} color="text-gold" />
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[.8fr_1.2fr]">
        <div className="space-y-5">
          <section className="glass-card overflow-hidden rounded-3xl p-5">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="hud-label">Primary bond</p>
                <h2 className="section-title mt-1">{featuredCompanionLabel}</h2>
              </div>
              <Sparkles size={18} className="text-gold" />
            </div>
            {resourceErrors.collection ? (
              <p className="py-10 text-center text-sm text-gold">
                Featured companion data is unavailable.
              </p>
            ) : favoritePokemon ? (
              <div className="relative overflow-hidden rounded-2xl border border-cyan/15 bg-gradient-to-br from-ocean/10 to-violet/10 p-5">
                <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-cyan/10 blur-3xl" />
                <div className="relative flex items-center gap-5">
                  <PokemonImage
                    animated
                    src={favoritePokemon.sprite}
                    alt={favoritePokemon.name}
                    className="h-32 w-32 object-contain drop-shadow-[0_18px_18px_rgba(0,0,0,.45)]"
                    animate={{ y: [0, -5, 0] }}
                    transition={{ duration: 4, repeat: Infinity }}
                  />
                  <div>
                    <p className="font-display text-xl font-bold capitalize">{favoritePokemon.nickname || favoritePokemon.name}</p>
                    <p className="mt-1 text-xs text-text-muted">
                      Level {favoritePokemon.level} · {favoritePokemon.favorite
                        ? 'Favorite companion'
                        : favoritePokemon.isStarter
                          ? 'Bonded starter'
                          : 'Roster companion'}
                    </p>
                    <div className="mt-3 flex gap-1">
                      {favoritePokemon.types.map((type) => <TypeBadge key={type} type={type} compact />)}
                    </div>
                    <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                      <MiniStat label="ATK" value={favoritePokemon.attack} />
                      <MiniStat label="DEF" value={favoritePokemon.defense} />
                      <MiniStat label="SPD" value={favoritePokemon.speed} />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="py-10 text-center text-sm text-text-muted">No bonded companion detected.</p>
            )}
          </section>

          <section className="glass-card rounded-3xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="hud-label">Pokédex archive</p>
                <h2 className="section-title mt-1">Collection progress</h2>
              </div>
              <span className="font-display text-lg font-bold text-violet">
                {resourceErrors.collection ? '—' : `${collectionProgress.toFixed(1)}%`}
              </span>
            </div>
            {resourceErrors.collection ? (
              <p className="py-6 text-center text-sm text-gold">
                Collection progress is unavailable.
              </p>
            ) : (
              <>
                <div className="progress-track !h-2">
                  <div className="h-full rounded-full bg-gradient-to-r from-violet to-cyan" style={{ width: `${collectionProgress}%` }} />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <ProfileStat label="Unique species" value={`${uniqueSpecies}/386`} color="text-cyan" compact />
                  <ProfileStat label="Level 16+" value={collectionList.filter((pokemon) => pokemon.level >= 16).length} color="text-violet" compact />
                </div>
              </>
            )}
          </section>
        </div>

        <div className="space-y-5">
          <section className="glass-card rounded-3xl p-5">
            <div className="mb-5">
              <p className="hud-label">Commendations</p>
              <h2 className="section-title mt-1">Trainer badges</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {badges.map(({ title, description, icon: Icon, earned, available, color }) => (
                <div
                  key={title}
                  className={`relative overflow-hidden rounded-2xl border p-4 ${
                    available && earned
                      ? 'border-white/10 bg-white/[0.035]'
                      : 'border-white/5 bg-black/10 opacity-45 grayscale'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`rounded-xl border border-white/7 bg-black/20 p-2.5 ${color}`}>
                      <Icon size={20} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-display text-sm font-bold">{title}</p>
                        {available && earned && <Check size={13} className="text-leaf" />}
                      </div>
                      <p className="mt-1 text-xs text-text-muted">
                        {available ? description : 'Collection data unavailable'}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="glass-card overflow-hidden rounded-3xl">
            <div className="border-b border-white/6 px-5 py-4">
              <p className="hud-label">Combat record</p>
              <h2 className="section-title mt-1">Recent battles</h2>
            </div>
            <div className="divide-y divide-white/6">
              {historyList.slice(0, 5).map((battle) => (
                <div key={battle._id} className="flex items-center gap-4 px-5 py-4">
                  <div className="flex -space-x-3">
                    <PokemonImage src={battle.playerPokemon.sprite} alt="" className="h-11 w-11 rounded-full border border-[#111827] bg-ocean/10 object-contain" />
                    <PokemonImage src={battle.enemyPokemon.sprite} alt="" className="h-11 w-11 rounded-full border border-[#111827] bg-ember/10 object-contain" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold capitalize">
                      {battle.playerPokemon.name} vs {battle.enemyPokemon.name}
                    </p>
                    <p className="mt-0.5 text-[10px] text-text-muted">
                      {battle.turns} turns · {new Date(battle.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 font-ui text-[9px] font-bold uppercase tracking-wider ${
                    battle.result === 'win'
                      ? 'bg-leaf/10 text-leaf'
                      : battle.result === 'loss'
                        ? 'bg-ember/10 text-ember'
                        : 'bg-white/5 text-text-muted'
                  }`}>
                    {battle.result}
                  </span>
                </div>
              ))}
              {resourceErrors.history ? (
                <p className="px-5 py-10 text-center text-sm text-gold">
                  Battle history is unavailable.
                </p>
              ) : !historyList.length ? (
                <p className="px-5 py-10 text-center text-sm text-text-muted">No combat records logged yet.</p>
              ) : null}
            </div>
          </section>
        </div>
      </div>

      <GameModal
        open={avatarModal}
        onClose={() => !savingAvatar && setAvatarModal(false)}
        title="Choose trainer signal"
        description="Your avatar appears in the HUD, profile, and Hall of Fame."
        footer={
          <div className="flex gap-3">
            <button type="button" className="game-button game-button-secondary flex-1" onClick={() => setAvatarModal(false)} disabled={savingAvatar}>
              Cancel
            </button>
            <button type="button" className="game-button flex-1" onClick={handleAvatar} disabled={savingAvatar || selectedAvatar === user.avatar}>
              {savingAvatar ? 'Updating…' : 'Apply avatar'}
            </button>
          </div>
        }
      >
        <div
          className="grid grid-cols-2 gap-3 sm:grid-cols-3"
          role="radiogroup"
          aria-label="Trainer avatar"
        >
          {AVATARS.map((option, index) => (
            <button
              key={option.key}
              type="button"
              role="radio"
              aria-checked={selectedAvatar === option.key}
              tabIndex={selectedAvatar === option.key ? 0 : -1}
              ref={(node) => {
                avatarRefs.current[index] = node;
              }}
              onKeyDown={(event) => handleAvatarKeyDown(event, index)}
              onClick={() => {
                setSelectedAvatar(option.key);
                sound('click');
              }}
              className={`relative rounded-2xl border p-4 text-center transition ${
                selectedAvatar === option.key
                  ? 'border-cyan/45 bg-cyan/10 shadow-[0_0_26px_rgba(35,230,255,.1)]'
                  : 'border-white/7 bg-white/[0.025] hover:border-white/15'
              }`}
            >
              <span className="text-4xl">{option.icon}</span>
              <span className="mt-2 block font-ui text-[10px] font-bold uppercase tracking-wider text-text-muted">
                {option.title}
              </span>
              {selectedAvatar === option.key && (
                <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-cyan text-midnight">
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
            </button>
          ))}
        </div>
      </GameModal>
    </PageTransition>
  );
}

function ProfileStat({ label, value, color, compact = false }) {
  return (
    <div className={`rounded-xl border border-white/7 bg-black/15 ${compact ? 'p-3' : 'p-4'}`}>
      <p className="hud-label">{label}</p>
      <p className={`${compact ? 'mt-1 text-base' : 'mt-1 text-xl'} font-display font-bold ${color}`}>{value}</p>
    </div>
  );
}

function MiniStat({ label, value }) {
  return (
    <div>
      <p className="font-display text-xs font-bold text-white">{value}</p>
      <p className="hud-label">{label}</p>
    </div>
  );
}
