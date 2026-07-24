import { motion } from 'framer-motion';
import {
  Crown,
  LoaderCircle,
  Medal,
  Search,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import LoadingScreen from '../components/LoadingScreen';
import PageHeader from '../components/PageHeader';
import PageTransition from '../components/PageTransition';
import { EmptyState, ErrorState } from '../components/StatePanel';
import { useAuth } from '../context/AuthContext';
import useAccessibleTabs from '../hooks/useAccessibleTabs';
import useUI from '../hooks/useUI';
import { getLeaderboard } from '../services/marketService';

const AVATARS = {
  trainer1: '🧑',
  trainer2: '👩',
  trainer3: '🧒',
  trainer4: '👨',
  trainer5: '👧',
  trainer6: '🧙',
};

const SORTS = [
  { key: 'xp', label: 'Trainer XP', icon: Sparkles, color: 'text-cyan' },
  { key: 'wins', label: 'Arena wins', icon: Swords, color: 'text-ember' },
  { key: 'pokemon', label: 'Vault size', icon: Shield, color: 'text-violet' },
];

const PODIUM = {
  0: {
    order: 'md:order-2',
    height: 'min-h-72',
    accent: 'text-gold',
    border: 'border-gold/35',
    glow: 'shadow-[0_0_60px_rgba(248,191,75,.12)]',
    pedestal: 'from-gold/25 to-gold/5',
  },
  1: {
    order: 'md:order-1',
    height: 'min-h-60 md:mt-12',
    accent: 'text-slate-200',
    border: 'border-slate-300/25',
    glow: '',
    pedestal: 'from-slate-300/15 to-slate-500/5',
  },
  2: {
    order: 'md:order-3',
    height: 'min-h-56 md:mt-16',
    accent: 'text-orange-400',
    border: 'border-orange-400/25',
    glow: '',
    pedestal: 'from-orange-500/15 to-orange-800/5',
  },
};

const getScore = (player, sort) => {
  if (sort === 'wins') return player.battleWins || 0;
  if (sort === 'pokemon') return player.pokemonCount || 0;
  return player.trainerXP || 0;
};

const getUnit = (sort) => (sort === 'wins' ? 'wins' : sort === 'pokemon' ? 'companions' : 'XP');

export default function Leaderboard() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sort, setSort] = useState('xp');
  const [loadedSort, setLoadedSort] = useState('');
  const [search, setSearch] = useState('');
  const [currentRank, setCurrentRank] = useState(null);
  const [totalPlayers, setTotalPlayers] = useState(0);
  const requestId = useRef(0);
  const { user } = useAuth();
  const { sound } = useUI();
  const { getPanelProps, getTabProps } = useAccessibleTabs({
    tabs: SORTS.map((option) => option.key),
    activeTab: sort,
    idPrefix: 'leaderboard-rankings',
    onChange: (nextSort) => {
      sound('click');
      setSort(nextSort);
    },
  });

  const load = useCallback(async (sortBy) => {
    const id = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const { data } = await getLeaderboard(sortBy);
      if (id === requestId.current) {
        setPlayers(data.entries);
        setCurrentRank(data.currentUserRank);
        setTotalPlayers(data.total);
        setLoadedSort(sortBy);
      }
    } catch (loadError) {
      if (id === requestId.current) {
        setError(loadError.response?.data?.message || 'Hall of Fame data is unavailable.');
      }
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(sort);
  }, [load, sort]);

  const visiblePlayers = useMemo(
    () =>
      players.filter((player) =>
        player.username.toLowerCase().includes(search.trim().toLowerCase()),
      ),
    [players, search],
  );

  const topPlayers = players.slice(0, 3);

  if (loading && !loadedSort) {
    return <LoadingScreen label="Updating Hall of Fame standings" />;
  }

  return (
    <PageTransition className="page-shell">
      <PageHeader
        eyebrow="Global trainer network"
        title="Hall of Fame"
        description="The top 50 trainers in the all-time standings, ranked by experience, arena victories, or owned companions."
        actions={
          <div className="flex items-center gap-3 rounded-2xl border border-cyan/20 bg-cyan/[0.07] px-4 py-3">
            <Trophy size={21} className="text-cyan" />
            <div>
              <p className="hud-label">Your current rank</p>
              <p className="font-display text-xl font-bold text-cyan">
                {currentRank ? `#${currentRank}` : 'Unavailable'}
              </p>
              <p className="text-[9px] text-text-muted">
                {currentRank
                  ? `of ${totalPlayers.toLocaleString()} trainers`
                  : 'Standings could not be loaded'}
              </p>
            </div>
          </div>
        }
      />

      <div
        className="mb-7 grid grid-cols-3 gap-1 rounded-2xl border border-white/7 bg-black/20 p-1.5"
        role="tablist"
        aria-label="Leaderboard ranking metric"
      >
        {SORTS.map(({ key, label, icon: Icon, color }, index) => (
          <button
            key={key}
            type="button"
            {...getTabProps(key, index)}
            className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-2 font-ui text-[9px] font-bold uppercase tracking-wider transition sm:text-xs ${
              sort === key
                ? 'border border-white/10 bg-white/[0.07] text-white shadow-lg'
                : 'text-text-muted hover:bg-white/[0.035] hover:text-white'
            }`}
          >
            <Icon size={15} className={sort === key ? color : ''} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {SORTS.filter((option) => option.key !== sort).map((option) => (
        <div key={option.key} hidden {...getPanelProps(option.key)} />
      ))}

      <div {...getPanelProps(sort)}>
        {error ? (
          <ErrorState message={error} onRetry={() => load(sort)} />
        ) : loading || loadedSort !== sort ? (
          <div
            className="glass-panel flex min-h-64 flex-col items-center justify-center rounded-3xl px-6 py-12 text-center"
            role="status"
            aria-live="polite"
          >
            <LoaderCircle size={30} className="animate-spin text-cyan" aria-hidden="true" />
            <p className="mt-4 font-display text-sm font-bold uppercase tracking-wider">
              Updating standings
            </p>
          </div>
        ) : (
          <>
          {topPlayers.length > 0 && (
            <section className="mb-8">
              <div className="mb-5 text-center">
                <p className="eyebrow justify-center before:hidden">All-time leaders</p>
                <h2 className="mt-2 font-display text-xl font-bold">The apex three</h2>
              </div>
              <div className="grid items-end gap-4 md:grid-cols-3">
                {topPlayers.map((player, index) => (
                  <PodiumCard key={player._id} player={player} index={index} sort={sort} />
                ))}
              </div>
            </section>
          )}

          <section className="glass-card overflow-hidden rounded-3xl">
            <div className="flex flex-col gap-4 border-b border-white/7 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="hud-label">Ranked standings</p>
                <h2 className="section-title mt-1">Trainer registry</h2>
              </div>
              <label className="relative w-full sm:max-w-xs">
                <span className="sr-only">Search trainers</span>
                <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="game-input !min-h-11 !pl-10"
                  placeholder="Filter the top 50 trainers…"
                />
              </label>
            </div>

            {visiblePlayers.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={Users}
                  title="No trainer signal found"
                  message="No trainer in the loaded top 50 matches this filter."
                />
              </div>
            ) : (
              <div className="divide-y divide-white/6">
                {visiblePlayers.map((player, index) => {
                  const originalRank = player.rank;
                  const isMe = String(player._id) === String(user._id);
                  return (
                    <motion.div
                      key={player._id}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: Math.min(index * 0.025, 0.25) }}
                      className={`relative flex items-center gap-3 px-4 py-4 transition sm:gap-4 sm:px-6 ${
                        isMe
                          ? 'bg-gradient-to-r from-cyan/10 to-transparent'
                          : 'hover:bg-white/[0.025]'
                      }`}
                    >
                      {isMe && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-cyan shadow-[0_0_10px_#23e6ff]" />}
                      <div className="w-8 shrink-0 text-center">
                        {originalRank <= 3 ? (
                          <Medal
                            size={20}
                            className={
                              originalRank === 1
                                ? 'mx-auto text-gold'
                                : originalRank === 2
                                  ? 'mx-auto text-slate-300'
                                  : 'mx-auto text-orange-400'
                            }
                          />
                        ) : (
                          <span className="font-display text-sm font-bold text-text-muted">#{originalRank}</span>
                        )}
                      </div>
                      <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/8 bg-gradient-to-br from-ocean/10 to-violet/10 text-xl">
                        {AVATARS[player.avatar] || '🧑'}
                        {originalRank === 1 && (
                          <Crown size={12} className="absolute -right-1 -top-1 text-gold" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className={`truncate font-display text-sm font-bold ${isMe ? 'text-cyan' : ''}`}>
                            {player.username}
                          </p>
                          {isMe && (
                            <span className="rounded-full bg-cyan/10 px-2 py-0.5 font-ui text-[8px] font-bold uppercase tracking-wider text-cyan">
                              You
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[10px] text-text-muted">
                          Level {player.trainerLevel} · {player.trainerXP.toLocaleString()} total XP
                        </p>
                      </div>
                      <div className="hidden items-center gap-4 text-center sm:flex">
                        <div className="min-w-12">
                          <p className="font-display text-xs font-bold text-leaf">{player.battleWins || 0}</p>
                          <p className="hud-label">Wins</p>
                        </div>
                        {player.pokemonCount !== undefined && (
                          <div className="min-w-12">
                            <p className="font-display text-xs font-bold text-violet">{player.pokemonCount}</p>
                            <p className="hud-label">Vault</p>
                          </div>
                        )}
                      </div>
                      <div className="min-w-20 text-right sm:min-w-28">
                        <p className="font-display text-base font-bold text-gold">
                          {getScore(player, sort).toLocaleString()}
                        </p>
                        <p className="hud-label">{getUnit(sort)}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </section>
          </>
        )}
      </div>
    </PageTransition>
  );
}

function PodiumCard({ player, index, sort }) {
  const layout = PODIUM[index];
  const style =
    player.rank === 1 ? PODIUM[0] : player.rank === 2 ? PODIUM[1] : PODIUM[2];
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08 + index * 0.08, type: 'spring', stiffness: 220, damping: 24 }}
      className={`${layout.order} ${layout.height} ${style.border} ${style.glow} glass-card relative flex flex-col items-center justify-end overflow-hidden rounded-3xl border p-5 text-center`}
    >
      <div className={`absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t ${style.pedestal} to-transparent`} />
      <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_center,white_1px,transparent_1px)] [background-size:24px_24px]" />
      {player.rank === 1 && (
        <motion.div
          animate={{ rotate: [0, 6, 0, -6, 0] }}
          transition={{ duration: 4, repeat: Infinity }}
          className="absolute top-4 text-gold"
        >
          <Crown size={30} fill="currentColor" />
        </motion.div>
      )}
      <div className="relative z-10">
        <div className={`relative mx-auto grid ${index === 0 ? 'h-20 w-20 text-4xl' : 'h-16 w-16 text-3xl'} place-items-center rounded-2xl border ${style.border} bg-black/25 shadow-xl`}>
          {AVATARS[player.avatar] || '🧑'}
          <span className={`absolute -bottom-2 rounded-full border border-white/10 bg-[#0c1422] px-2 py-0.5 font-display text-[9px] font-bold ${style.accent}`}>
            #{player.rank}
          </span>
        </div>
        <p className={`mt-5 font-ui text-[9px] font-bold uppercase tracking-[0.2em] ${style.accent}`}>
          {player.rank === 1 ? 'CHAMPION' : `RANK ${player.rank}`}
        </p>
        <h3 className="mt-1 font-display font-bold">{player.username}</h3>
        <p className="mt-1 text-[10px] text-text-muted">Trainer Level {player.trainerLevel}</p>
        <div className="mt-4 rounded-xl border border-white/7 bg-black/20 px-4 py-2">
          <p className={`font-display text-xl font-bold ${style.accent}`}>{getScore(player, sort).toLocaleString()}</p>
          <p className="hud-label">{getUnit(sort)}</p>
        </div>
      </div>
    </motion.article>
  );
}
