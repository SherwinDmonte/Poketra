import { motion } from 'framer-motion';
import {
  ArrowRight,
  Backpack,
  CheckCircle2,
  Clock3,
  Coins,
  Compass,
  Gift,
  Map,
  ScrollText,
  Shield,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import GameLogo from '../components/GameLogo';
import LoadingScreen from '../components/LoadingScreen';
import PageTransition from '../components/PageTransition';
import PokemonImage from '../components/PokemonImage';
import TypeBadge from '../components/TypeBadge';
import { useAuth } from '../context/AuthContext';
import useDailyRewardStatus from '../hooks/useDailyRewardStatus';
import useUI from '../hooks/useUI';
import { getBattleHistory } from '../services/battleService';
import { getCollection } from '../services/pokemonService';
import {
  claimDailyReward,
  getQuests,
} from '../services/questService';
import { getInventory } from '../services/shopService';

const QUICK_ACTIONS = [
  {
    to: '/explore',
    title: 'Explore the Wilds',
    description: 'Track an unknown energy signature',
    icon: Compass,
    gradient: 'from-emerald-500/20 to-cyan-500/5',
    color: 'text-leaf',
  },
  {
    to: '/battle',
    title: 'Enter the Arena',
    description: 'Test your bonded companion',
    icon: Swords,
    gradient: 'from-ember/20 to-orange-500/5',
    color: 'text-ember',
  },
  {
    to: '/collection',
    title: 'Open Pokédex Vault',
    description: 'Review and prepare your roster',
    icon: Shield,
    gradient: 'from-ocean/20 to-violet/5',
    color: 'text-ocean',
  },
  {
    to: '/shop',
    title: 'Visit the Quartermaster',
    description: 'Restock for the next expedition',
    icon: ShoppingBag,
    gradient: 'from-gold/20 to-orange-500/5',
    color: 'text-gold',
  },
];

const INVENTORY_ITEMS = [
  ['pokeball', 'Capture Orbs', '🔴'],
  ['greatball', 'Great Orbs', '🔵'],
  ['potion', 'Potions', '🧪'],
  ['rarecandy', 'Rare Candy', '💎'],
];

const formatTime = (date) => {
  if (!date) return 'Calculating';
  const diff = new Date(date).getTime() - Date.now();
  if (diff <= 0) return 'Ready now';
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  return `${hours}h ${minutes}m`;
};

export default function Dashboard() {
  const { user, updateUser } = useAuth();
  const { notify } = useUI();
  const {
    status: dailyStatus,
    loading: dailyLoading,
    error: dailyError,
    refresh: refreshDailyStatus,
    markClaimed: markDailyClaimed,
  } = useDailyRewardStatus();
  const [collection, setCollection] = useState(null);
  const [inventory, setInventory] = useState(null);
  const [quests, setQuests] = useState(null);
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [claimingDaily, setClaimingDaily] = useState(false);
  const [resourceErrors, setResourceErrors] = useState({});
  const [, setTick] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setResourceErrors({});
    const results = await Promise.allSettled([
      getCollection(),
      getInventory(),
      getQuests(),
      getBattleHistory(),
    ]);

    const resources = [
      ['collection', setCollection],
      ['inventory', setInventory],
      ['quests', setQuests],
      ['battle history', setHistory],
    ];
    const nextErrors = {};
    results.forEach((result, index) => {
      const [name, setter] = resources[index];
      if (result.status === 'fulfilled') {
        setter(result.value.data);
      } else {
        setter(null);
        nextErrors[name] =
          result.reason?.response?.data?.message || `${name} is unavailable.`;
      }
    });
    setResourceErrors(nextErrors);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!dailyStatus?.nextClaimAt) return undefined;
    const timer = window.setInterval(() => setTick((value) => value + 1), 60000);
    return () => window.clearInterval(timer);
  }, [dailyStatus]);

  const handleClaimDaily = async () => {
    setClaimingDaily(true);
    try {
      const { data } = await claimDailyReward();
      markDailyClaimed(data);
      setInventory(data.inventory);
      setResourceErrors((current) => {
        const next = { ...current };
        delete next.inventory;
        return next;
      });
      updateUser({ coins: data.coins });
      notify({
        type: 'reward',
        title: 'Daily cache secured',
        message: `You received ${data.rewards.coins} coins and fresh supplies.`,
      });
    } catch (error) {
      refreshDailyStatus({ force: true }).catch(() => {});
      notify({
        type: 'error',
        title: 'Cache unavailable',
        message: error.response?.data?.message || 'Could not claim the daily reward.',
      });
    } finally {
      setClaimingDaily(false);
    }
  };

  const collectionList = collection || [];
  const questList = quests || [];
  const historyList = history || [];
  const featuredPokemon =
    collectionList.find((pokemon) => pokemon.favorite) ||
    collectionList.find((pokemon) => pokemon.isStarter) ||
    collectionList[0] ||
    null;
  const currentXP = user.trainerXP % 100;
  const completedQuests = questList.filter((quest) => quest.completed).length;
  const activeQuests = questList.filter((quest) => !quest.claimed).slice(0, 3);
  const collectionHealth = useMemo(() => {
    if (!collection?.length) return 0;
    return Math.round(
      collection.reduce((sum, pokemon) => sum + pokemon.hp / pokemon.maxHp, 0) /
        collection.length *
        100,
    );
  }, [collection]);

  if (loading || (dailyLoading && !dailyStatus && !dailyError)) {
    return <LoadingScreen label="Synchronizing command center" />;
  }

  const unavailableResources = [
    ...Object.keys(resourceErrors),
    ...(dailyError ? ['daily rewards'] : []),
  ];

  return (
    <PageTransition className="page-shell">
      {unavailableResources.length > 0 && (
        <div className="mb-4 flex items-center justify-between gap-4 rounded-xl border border-gold/20 bg-gold/[0.06] px-4 py-3 text-sm text-gold">
          <span>
            Unavailable: {unavailableResources.join(', ')}.
          </span>
          <button
            type="button"
            onClick={() => {
              load();
              if (dailyError) refreshDailyStatus({ force: true }).catch(() => {});
            }}
            className="font-ui font-bold uppercase tracking-wide"
          >
            Retry
          </button>
        </div>
      )}

      <section className="relative grid min-h-[24rem] overflow-hidden rounded-[2rem] border border-white/10 shadow-[0_30px_90px_rgba(0,0,0,.35)] lg:grid-cols-[1.1fr_.9fr]">
        <div className="cinematic-backdrop absolute inset-0" />
        <div className="noise" />
        <div className="relative z-10 flex flex-col justify-center px-6 py-10 sm:px-10 lg:px-12">
          <GameLogo variant="nav" className="mb-3" priority />
          <p className="eyebrow mb-4">Trainer command center</p>
          <h1 className="max-w-2xl font-display text-3xl font-bold leading-tight tracking-[-0.045em] text-white sm:text-5xl">
            Welcome back,
            <span className="block text-gradient">{user.username}</span>
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Review your current roster, supplies, missions, and battle record before choosing the
            next expedition.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/explore" className="game-button">
              <Compass size={17} />
              Begin expedition
            </Link>
            <Link to="/quests" className="game-button game-button-secondary">
              <ScrollText size={17} />
              Review missions
            </Link>
          </div>

          <div className="mt-8 max-w-md">
            <div className="mb-2 flex items-center justify-between">
              <span className="hud-label">Trainer progression</span>
              <span className="font-display text-xs font-bold text-cyan">
                LV {user.trainerLevel} · {currentXP}/100 XP
              </span>
            </div>
            <div className="progress-track !h-2">
              <div className="progress-fill" style={{ width: `${currentXP}%` }} />
            </div>
          </div>
        </div>

        <div className="relative z-10 hidden min-h-0 min-w-0 items-stretch justify-center lg:flex">
          {resourceErrors.collection ? (
            <div className="mb-16 text-center text-slate-400">
              <Shield className="mx-auto mb-3 text-gold" />
              <p className="font-display text-sm font-bold">Companion data unavailable</p>
            </div>
          ) : featuredPokemon ? (
            <motion.div
              className="relative flex h-full min-h-0 min-w-0 w-full items-center justify-center px-5 pb-24 pt-6 xl:px-8"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.7 }}
            >
              <div className="absolute bottom-8 h-44 w-72 rounded-full bg-cyan/15 blur-[60px]" />
              <PokemonImage
                animated
                src={featuredPokemon.sprite}
                alt={featuredPokemon.nickname || featuredPokemon.name}
                className="relative z-10 block h-full max-h-[21rem] w-full max-w-[21rem] object-contain object-center drop-shadow-[0_30px_25px_rgba(0,0,0,.6)]"
                animate={{ y: [0, -9, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                loading="eager"
                decoding="async"
              />
              <div className="glass-panel absolute bottom-7 right-7 z-20 min-w-48 rounded-2xl p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="hud-label">
                      {featuredPokemon.favorite
                        ? 'Favorite companion'
                        : featuredPokemon.isStarter
                          ? 'Starter companion'
                          : 'Roster companion'}
                    </p>
                    <p className="mt-1 font-display font-bold capitalize">
                      {featuredPokemon.nickname || featuredPokemon.name}
                    </p>
                  </div>
                  <span className="rounded-lg border border-cyan/20 bg-cyan/10 px-2 py-1 font-display text-xs font-bold text-cyan">
                    LV {featuredPokemon.level}
                  </span>
                </div>
                <div className="mt-2 flex gap-1">
                  {featuredPokemon.types.map((type) => (
                    <TypeBadge key={type} type={type} compact />
                  ))}
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="mb-16 text-center text-slate-400">
              <Shield className="mx-auto mb-3 text-cyan" />
              <p className="font-display text-sm font-bold">Choose a companion to begin</p>
            </div>
          )}
        </div>
      </section>

      <section className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <HudStat
          icon={Coins}
          label="Coin reserve"
          value={user.coins.toLocaleString()}
          accent="text-gold"
          note="Available funds"
        />
        <HudStat
          icon={Trophy}
          label="Arena record"
          value={`${user.battleWins}W`}
          accent="text-leaf"
          note={`${user.battleLosses} defeats`}
        />
        <HudStat
          icon={Shield}
          label="Vault strength"
          value={resourceErrors.collection ? '—' : collectionList.length}
          accent="text-ocean"
          note={resourceErrors.collection ? 'Vault unavailable' : `${collectionHealth}% average health`}
        />
        <HudStat
          icon={CheckCircle2}
          label="Mission sync"
          value={resourceErrors.quests ? '—' : `${completedQuests}/${questList.length}`}
          accent="text-violet"
          note={resourceErrors.quests ? 'Missions unavailable' : 'Objectives complete'}
        />
      </section>

      <section className="mt-8">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <p className="eyebrow mb-2">Choose your path</p>
            <h2 className="section-title">Quick deployment</h2>
          </div>
          <Link to="/explore" className="hidden items-center gap-1 text-xs font-semibold text-cyan sm:flex">
            Start expedition <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {QUICK_ACTIONS.map((action, index) => (
            <motion.div
              key={action.to}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 * index }}
            >
              <Link
                to={action.to}
                className={`glass-card glass-card-hover group block h-full rounded-2xl bg-gradient-to-br ${action.gradient} p-5`}
              >
                <div className={`mb-5 inline-flex rounded-xl border border-white/8 bg-black/15 p-3 ${action.color}`}>
                  <action.icon size={22} />
                </div>
                <h3 className="font-display text-sm font-bold">{action.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-text-muted">{action.description}</p>
                <div className={`mt-5 flex items-center gap-1 font-ui text-xs font-bold uppercase tracking-wide ${action.color}`}>
                  Deploy <ArrowRight size={13} className="transition group-hover:translate-x-1" />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="mt-8 grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
        <div className="space-y-5">
          <div className="glass-card overflow-hidden rounded-3xl">
            <div className="flex items-center justify-between border-b border-white/6 px-5 py-4">
              <div>
                <p className="hud-label">Expedition gateway</p>
                <h2 className="section-title mt-1">Wild encounter route</h2>
              </div>
              <span className="flex items-center gap-2 rounded-full border border-cyan/20 bg-cyan/10 px-3 py-1 font-ui text-[10px] font-bold uppercase tracking-wide text-cyan">
                Random encounters
              </span>
            </div>
            <Link
              to="/explore"
              className="group relative block min-h-64 overflow-hidden bg-[url('/assets/poketra-world.jpg')] bg-cover bg-center"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-[#090f1b]/85 via-[#090f1b]/25 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090f1b] via-transparent to-transparent" />
              <div className="relative z-10 flex min-h-64 max-w-md flex-col justify-end p-6">
                <div className="mb-3 inline-flex w-fit items-center gap-2 rounded-full border border-cyan/20 bg-black/35 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan backdrop-blur">
                  <Map size={12} /> Generations I–III
                </div>
                <h3 className="font-display text-xl font-bold">Generate a wild encounter</h3>
                <p className="mt-1 text-sm text-slate-300">
                  Encounter strength scales with your trainer level and every successful capture
                  is saved to your collection.
                </p>
                <span className="mt-4 flex items-center gap-1 text-xs font-bold text-cyan">
                  Open wild expedition <ArrowRight size={14} className="transition group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="glass-card rounded-3xl p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="hud-label">Field archive</p>
                  <h2 className="section-title mt-1">Recent catches</h2>
                </div>
                <Link
                  to="/collection"
                  className="text-cyan"
                  aria-label="Open full collection"
                >
                  <ArrowRight size={17} />
                </Link>
              </div>
              <div className="space-y-2">
                {collectionList.slice(0, 3).map((pokemon) => (
                  <Link
                    key={pokemon._id}
                    to={`/pokemon/${pokemon._id}`}
                    className="flex items-center gap-3 rounded-xl border border-white/6 bg-white/[0.025] p-2.5 transition hover:border-cyan/20 hover:bg-white/[0.045]"
                  >
                    <div className="grid h-11 w-11 place-items-center rounded-xl bg-cyan/[0.055]">
                      <PokemonImage src={pokemon.sprite} alt="" className="h-10 w-10 object-contain" loading="lazy" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-xs font-bold capitalize">{pokemon.name}</p>
                      <p className="text-[10px] text-text-muted">Level {pokemon.level} · {pokemon.types.join(' / ')}</p>
                    </div>
                    <Sparkles size={13} className="text-cyan/70" />
                  </Link>
                ))}
                {resourceErrors.collection ? (
                  <p className="py-8 text-center text-xs text-gold">
                    Collection data is unavailable.
                  </p>
                ) : !collectionList.length ? (
                  <p className="py-8 text-center text-xs text-text-muted">
                    No catches archived yet.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="glass-card rounded-3xl p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <p className="hud-label">Combat telemetry</p>
                  <h2 className="section-title mt-1">Battle history</h2>
                </div>
                <Link
                  to="/battle"
                  className="text-ember"
                  aria-label="Open battle arena"
                >
                  <ArrowRight size={17} />
                </Link>
              </div>
              <div className="space-y-2">
                {historyList.slice(0, 3).map((battle) => (
                  <div
                    key={battle._id}
                    className="flex items-center gap-3 rounded-xl border border-white/6 bg-white/[0.025] p-3"
                  >
                    <div className={`grid h-8 w-8 place-items-center rounded-lg ${
                      battle.result === 'win' ? 'bg-leaf/10 text-leaf' : battle.result === 'loss' ? 'bg-ember/10 text-ember' : 'bg-white/5 text-text-muted'
                    }`}>
                      {battle.result === 'win' ? <Trophy size={14} /> : <Swords size={14} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold capitalize">
                        {battle.playerPokemon.name} vs {battle.enemyPokemon.name}
                      </p>
                      <p className="text-[10px] text-text-muted">{battle.turns} turns</p>
                    </div>
                    <span className={`font-ui text-[9px] font-bold uppercase ${
                      battle.result === 'win' ? 'text-leaf' : battle.result === 'loss' ? 'text-ember' : 'text-text-muted'
                    }`}>
                      {battle.result}
                    </span>
                  </div>
                ))}
                {resourceErrors['battle history'] ? (
                  <p className="py-8 text-center text-xs text-gold">
                    Battle history is unavailable.
                  </p>
                ) : !historyList.length ? (
                  <p className="py-8 text-center text-xs text-text-muted">
                    No arena telemetry yet.
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-5">
          <div
            className={`relative overflow-hidden rounded-3xl border p-5 ${
              dailyStatus?.canClaim
                ? 'border-gold/30 bg-gradient-to-br from-gold/16 via-[#151a25] to-[#0d1422] shadow-[0_0_50px_rgba(248,191,75,.08)]'
                : 'border-white/8 bg-gradient-to-br from-[#151d2e] to-[#0b111e]'
            }`}
          >
            <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full bg-gold/12 blur-3xl" />
            <div className="relative flex items-start justify-between">
              <div className="rounded-2xl border border-gold/20 bg-gold/10 p-3 text-gold">
                <Gift size={24} />
              </div>
              <span className="flex items-center gap-1.5 font-ui text-[10px] font-bold uppercase tracking-wider text-text-muted">
                <Clock3 size={12} />
                {dailyError
                  ? 'Status unavailable'
                  : dailyStatus?.canClaim
                    ? 'Available now'
                    : formatTime(dailyStatus?.nextClaimAt)}
              </span>
            </div>
            <h2 className="mt-5 font-display text-lg font-bold">Daily supply cache</h2>
            <p className="mt-1 text-sm leading-relaxed text-text-muted">
              Coins, capture orbs, and a chance at rare expedition gear.
            </p>
            <button
              type="button"
              onClick={handleClaimDaily}
              disabled={Boolean(dailyError) || !dailyStatus?.canClaim || claimingDaily}
              className="game-button mt-5 w-full"
            >
              <Gift size={16} />
              {claimingDaily
                ? 'Opening cache…'
                : dailyError
                  ? 'Cache unavailable'
                  : dailyStatus?.canClaim
                    ? 'Claim cache'
                    : 'Cache secured'}
            </button>
          </div>

          <div className="glass-card rounded-3xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="hud-label">Current directives</p>
                <h2 className="section-title mt-1">Mission tracker</h2>
              </div>
              <Link
                to="/quests"
                className="text-violet"
                aria-label="Open quest operations"
              >
                <ArrowRight size={17} />
              </Link>
            </div>
            <div className="space-y-4">
              {activeQuests.map((quest) => {
                const percent = Math.min(100, (quest.progress / quest.target) * 100);
                return (
                  <div key={quest._id}>
                    <div className="mb-1.5 flex items-center justify-between gap-3">
                      <p className="truncate text-xs font-semibold">{quest.title}</p>
                      <span className="font-display text-[10px] font-bold text-cyan">
                        {quest.progress}/{quest.target}
                      </span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                );
              })}
              {resourceErrors.quests ? (
                <div className="py-5 text-center">
                  <ScrollText size={22} className="mx-auto text-gold" />
                  <p className="mt-2 text-xs text-gold">Mission data is unavailable.</p>
                </div>
              ) : !activeQuests.length ? (
                <div className="py-5 text-center">
                  <CheckCircle2 size={22} className="mx-auto text-leaf" />
                  <p className="mt-2 text-xs text-text-muted">All current directives secured.</p>
                </div>
              ) : null}
            </div>
          </div>

          <div className="glass-card rounded-3xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="hud-label">Field loadout</p>
                <h2 className="section-title mt-1">Inventory summary</h2>
              </div>
              <Link
                to="/inventory"
                className="text-cyan"
                aria-label="Open inventory"
              >
                <Backpack size={17} />
              </Link>
            </div>
            {resourceErrors.inventory ? (
              <p className="py-8 text-center text-xs text-gold">
                Inventory data is unavailable.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {INVENTORY_ITEMS.map(([key, label, icon]) => (
                  <div key={key} className="rounded-xl border border-white/6 bg-white/[0.025] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-lg">{icon}</span>
                      <span className="font-display text-lg font-bold">{inventory?.[key] || 0}</span>
                    </div>
                    <p className="mt-2 font-ui text-[9px] font-bold uppercase tracking-wider text-text-muted">{label}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </PageTransition>
  );
}

function HudStat({ icon: Icon, label, value, accent, note }) {
  return (
    <div className="glass-card glass-card-hover flex items-center gap-4 rounded-2xl p-4">
      <div className={`rounded-xl border border-white/8 bg-white/[0.035] p-3 ${accent}`}>
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <p className="hud-label">{label}</p>
        <p className={`mt-0.5 font-display text-xl font-bold ${accent}`}>{value}</p>
        <p className="truncate text-[10px] text-text-muted">{note}</p>
      </div>
    </div>
  );
}
