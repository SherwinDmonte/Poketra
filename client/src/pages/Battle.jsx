import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Clock3,
  Coins,
  Crown,
  Footprints,
  Heart,
  HeartPulse,
  History,
  Medal,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  executeTurn,
  fleeBattle,
  getActiveBattle,
  getBattleHistory,
  startBattle,
} from '../services/battleService';
import { getCollection } from '../services/pokemonService';
import { useAuth } from '../context/AuthContext';
import PageTransition from '../components/PageTransition';
import PageHeader from '../components/PageHeader';
import LoadingScreen from '../components/LoadingScreen';
import GameModal from '../components/GameModal';
import PokemonImage from '../components/PokemonImage';
import TypeBadge from '../components/TypeBadge';
import { EmptyState, ErrorState } from '../components/StatePanel';
import useUI from '../hooks/useUI';

function getHpGradient(percent) {
  if (percent > 50) return 'from-emerald-400 via-leaf to-cyan';
  if (percent > 20) return 'from-amber-300 via-gold to-orange-500';
  return 'from-rose-400 via-ember to-red-700';
}

function getResultStyle(result) {
  if (result === 'win') {
    return {
      label: 'Victory',
      icon: Trophy,
      text: 'text-gold',
      border: 'border-gold/25',
      background: 'bg-gold/10',
    };
  }
  if (result === 'loss') {
    return {
      label: 'Defeat',
      icon: Skull,
      text: 'text-ember',
      border: 'border-ember/25',
      background: 'bg-ember/10',
    };
  }
  return {
    label: 'Retreated',
    icon: Footprints,
    text: 'text-violet',
    border: 'border-violet/25',
    background: 'bg-violet/10',
  };
}

function getRequestError(error, fallback) {
  return error.response?.data?.message || fallback;
}

function getEffectivenessNote(effectiveness) {
  if (effectiveness === 0) return 'It had no effect (0×).';
  if (effectiveness > 1) {
    return `It was super effective (${effectiveness}×).`;
  }
  if (effectiveness < 1) {
    return `It was not very effective (${effectiveness}×).`;
  }
  return 'It had neutral effectiveness (1×).';
}

function formatTurnEntry(entry, playerName, enemyName) {
  if (typeof entry === 'string') return entry;
  const attacker = entry.attacker === 'player' ? playerName : enemyName;
  const stabNote = entry.stab > 1 ? ' Same-type attack bonus applied.' : '';
  return `${attacker} used ${entry.move}! Dealt ${entry.damage} damage. ${getEffectivenessNote(entry.effectiveness)}${stabNote}`;
}

function CombatantHud({ pokemon, side, effectsEnabled }) {
  const hpPercent = pokemon?.maxHp
    ? Math.max(0, Math.min(100, (pokemon.hp / pokemon.maxHp) * 100))
    : 0;
  const isPlayer = side === 'player';

  return (
    <div
      className={`w-[min(15rem,72vw)] rounded-2xl border border-white/12 bg-[#07101d]/85 p-3.5 shadow-2xl backdrop-blur-xl sm:w-64 sm:p-4 ${
        isPlayer ? 'rounded-br-md' : 'rounded-tl-md'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="hud-label">{isPlayer ? 'Vanguard' : 'Wild challenger'}</p>
          <h2 className="mt-1 truncate font-display text-base font-bold capitalize text-white sm:text-lg">
            {pokemon?.name || 'Unknown'}
          </h2>
        </div>
        <span className="shrink-0 rounded-lg border border-white/10 bg-white/5 px-2 py-1 font-display text-[10px] font-bold text-slate-200">
          LV. {pokemon?.level ?? '—'}
        </span>
      </div>

      {pokemon?.types?.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {pokemon.types.map((type) => <TypeBadge key={type} type={type} compact />)}
        </div>
      )}

      <div className="mt-3">
        <div className="mb-1.5 flex items-center justify-between text-[10px]">
          <span className="flex items-center gap-1.5 font-ui font-bold uppercase tracking-[0.13em] text-text-muted">
            <Heart size={11} />
            HP
          </span>
          <span className="font-mono text-slate-200">
            {pokemon?.hp ?? 0} / {pokemon?.maxHp ?? 0}
          </span>
        </div>
        <div className="progress-track h-2">
          <motion.div
            className={`progress-fill bg-gradient-to-r ${getHpGradient(hpPercent)}`}
            initial={false}
            animate={{ width: `${hpPercent}%` }}
            transition={{ duration: effectsEnabled ? 0.7 : 0, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      </div>
    </div>
  );
}

function ArenaAtmosphere({ effectsEnabled }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#080d1d_0%,#101b35_43%,#071a20_72%,#071014_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(88,91,255,.2),transparent_28%),radial-gradient(circle_at_80%_16%,rgba(35,230,255,.13),transparent_26%),linear-gradient(0deg,rgba(1,5,12,.62),transparent_48%)]" />

      <motion.div
        className="absolute left-[-20%] top-[8%] h-32 w-[70%] rounded-full bg-slate-300/8 blur-3xl"
        animate={effectsEnabled ? { x: ['0%', '110%', '0%'], opacity: [0.06, 0.2, 0.06] } : undefined}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute right-[-30%] top-[28%] h-28 w-[80%] rounded-full bg-violet/10 blur-3xl"
        animate={effectsEnabled ? { x: ['10%', '-95%', '10%'], opacity: [0.08, 0.25, 0.08] } : undefined}
        transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className="absolute inset-x-[-12%] bottom-[-22%] h-[55%] rounded-[50%] border border-cyan/10 bg-[radial-gradient(ellipse_at_center,rgba(20,88,91,.3),rgba(3,15,20,.94)_62%)] shadow-[inset_0_18px_65px_rgba(35,230,255,.05)]" />
      <div className="absolute bottom-[20%] left-[9%] h-12 w-[32%] rounded-[50%] bg-black/60 blur-xl" />
      <div className="absolute right-[8%] top-[45%] h-10 w-[27%] rounded-[50%] bg-black/55 blur-xl" />

      {[12, 27, 42, 58, 73, 88].map((left, index) => (
        <motion.span
          key={left}
          className="absolute bottom-[3%] h-20 w-px bg-gradient-to-t from-transparent via-cyan/20 to-transparent"
          style={{ left: `${left}%` }}
          animate={effectsEnabled ? { opacity: [0.1, 0.55, 0.1], scaleY: [0.65, 1.2, 0.65] } : undefined}
          transition={{ duration: 2.2 + index * 0.25, delay: -index * 0.35, repeat: Infinity }}
        />
      ))}

      <motion.div
        className="absolute right-[14%] top-0 h-[42%] w-px origin-top bg-gradient-to-b from-cyan/60 via-cyan/10 to-transparent shadow-[0_0_18px_rgba(35,230,255,.5)]"
        animate={effectsEnabled ? { opacity: [0, 0, 0.9, 0, 0], scaleY: [0.1, 0.1, 1, 0.4, 0.1] } : undefined}
        transition={{ duration: 6.5, repeat: Infinity, times: [0, 0.72, 0.74, 0.77, 1] }}
      />
      <div className="noise" />
    </div>
  );
}

function BattleHistoryPanel({ history, effectsEnabled, error, onRetry }) {
  if (error) {
    return (
      <ErrorState
        title="Combat archive unavailable"
        message={error}
        onRetry={onRetry}
      />
    );
  }

  if (history.length === 0) {
    return (
      <EmptyState
        title="No battle records"
        message="Your victories, defeats, and tactical retreats will be archived here."
        icon={History}
      />
    );
  }

  return (
    <motion.div
      className="space-y-3"
      initial={effectsEnabled ? { opacity: 0, x: 12 } : false}
      animate={{ opacity: 1, x: 0 }}
    >
      {history.map((entry, index) => {
        const style = getResultStyle(entry.result);
        const ResultIcon = style.icon;
        return (
          <motion.article
            key={entry._id}
            className="glass-card rounded-2xl p-4 sm:p-5"
            initial={effectsEnabled ? { opacity: 0, y: 12 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(index * 0.045, 0.3) }}
          >
            <div className="flex items-center gap-3 sm:gap-5">
              <div className="relative h-16 w-24 shrink-0">
                <PokemonImage
                  src={entry.playerPokemon?.sprite}
                  alt={entry.playerPokemon?.name || 'Your Pokémon'}
                  className="absolute bottom-0 left-0 h-14 w-14 object-contain drop-shadow-lg"
                />
                <PokemonImage
                  src={entry.enemyPokemon?.sprite}
                  alt={entry.enemyPokemon?.name || 'Opponent'}
                  className="absolute right-0 top-0 h-12 w-12 object-contain opacity-80 drop-shadow-lg"
                />
                <span className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 font-display text-[10px] font-bold text-text-muted">
                  VS
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-sm font-bold capitalize text-white sm:text-base">
                  {entry.playerPokemon?.name} <span className="text-text-muted">vs</span> {entry.enemyPokemon?.name}
                </p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-text-muted">
                  <span className="flex items-center gap-1.5">
                    <Zap size={12} />
                    {entry.turns} {entry.turns === 1 ? 'turn' : 'turns'}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock3 size={12} />
                    {new Date(entry.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <span className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[10px] font-bold uppercase tracking-wider ${style.border} ${style.background} ${style.text}`}>
                <ResultIcon size={13} />
                <span className="hidden sm:inline">{style.label}</span>
              </span>
            </div>
          </motion.article>
        );
      })}
    </motion.div>
  );
}

export default function Battle() {
  const [phase, setPhase] = useState('select');
  const [battleId, setBattleId] = useState('');
  const [battleRevision, setBattleRevision] = useState(0);
  const [collection, setCollection] = useState([]);
  const [player, setPlayer] = useState(null);
  const [enemy, setEnemy] = useState(null);
  const [log, setLog] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resourceErrors, setResourceErrors] = useState({
    active: '',
    collection: '',
    history: '',
  });
  const [battleError, setBattleError] = useState('');
  const [acting, setActing] = useState(false);
  const [selectedPokemonId, setSelectedPokemonId] = useState('');
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [turnCount, setTurnCount] = useState(0);
  const [cameraShake, setCameraShake] = useState(false);
  const [impactEffects, setImpactEffects] = useState([]);
  const [resultOpen, setResultOpen] = useState(false);
  const logRef = useRef(null);
  const shakeTimerRef = useRef(null);
  const impactTimerRef = useRef(null);
  const { refreshUser } = useAuth();
  const { effectsEnabled, notify, sound } = useUI();

  const hydrateBattle = useCallback((session, { resumed = false } = {}) => {
    if (!session) return;

    const sessionPlayer = session.player;
    const sessionEnemy = session.enemy;
    setBattleId(session.battleId);
    setBattleRevision(session.revision ?? 0);
    setPlayer(sessionPlayer);
    setEnemy(sessionEnemy);
    setTurnCount(session.turns ?? session.turn ?? 0);
    setImpactEffects([]);
    setBattleError('');

    const sessionLog = (session.log || []).map((entry) =>
      formatTurnEntry(entry, sessionPlayer.name, sessionEnemy.name),
    );
    setLog([
      `${resumed || session.resumed ? 'Battle resumed' : 'Battle start'}! ${sessionPlayer.name} vs ${sessionEnemy.name}!`,
      ...sessionLog,
    ]);

    if (session.status === 'ongoing') {
      setPhase('fighting');
      setResult(null);
      setResultOpen(false);
    } else {
      setPhase('result');
      setResult(session);
      setResultOpen(true);
    }
  }, []);

  const loadArena = useCallback(async () => {
    setLoading(true);
    setResourceErrors({ active: '', collection: '', history: '' });

    const [collectionResult, historyResult, activeResult] =
      await Promise.allSettled([
        getCollection(),
        getBattleHistory(),
        getActiveBattle(),
      ]);
    const nextErrors = { active: '', collection: '', history: '' };

    if (collectionResult.status === 'fulfilled') {
      setCollection(collectionResult.value.data);
    } else {
      setCollection([]);
      nextErrors.collection = getRequestError(
        collectionResult.reason,
        'Your battle roster could not be loaded.',
      );
    }

    if (historyResult.status === 'fulfilled') {
      setHistory(historyResult.value.data);
    } else {
      setHistory([]);
      nextErrors.history = getRequestError(
        historyResult.reason,
        'Battle history is temporarily unavailable.',
      );
    }

    if (activeResult.status === 'fulfilled') {
      const activeSession = activeResult.value.data.battle;
      if (activeSession) {
        hydrateBattle(activeSession, { resumed: true });
      } else {
        setBattleId('');
        setBattleRevision(0);
        setPhase('select');
      }
    } else {
      nextErrors.active = getRequestError(
        activeResult.reason,
        'The arena could not verify whether a battle is already active.',
      );
    }

    setResourceErrors(nextErrors);
    setLoading(false);
  }, [hydrateBattle]);

  useEffect(() => {
    loadArena();
  }, [loadArena]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [log]);

  useEffect(() => () => {
    window.clearTimeout(shakeTimerRef.current);
    window.clearTimeout(impactTimerRef.current);
  }, []);

  const triggerImpact = (entries) => {
    window.clearTimeout(shakeTimerRef.current);
    window.clearTimeout(impactTimerRef.current);

    const timestamp = Date.now();
    setImpactEffects(entries.map((entry, index) => ({
      id: `${timestamp}-${index}`,
      target: entry.attacker === 'player' ? 'enemy' : 'player',
      damage: entry.damage,
      move: entry.move,
    })));
    setCameraShake(true);

    shakeTimerRef.current = window.setTimeout(() => setCameraShake(false), 320);
    impactTimerRef.current = window.setTimeout(() => setImpactEffects([]), 1050);
  };

  const refreshHistory = async () => {
    setResourceErrors((current) => ({ ...current, history: '' }));
    try {
      const response = await getBattleHistory();
      setHistory(response.data);
    } catch (error) {
      setHistory([]);
      setResourceErrors((current) => ({
        ...current,
        history: getRequestError(
          error,
          'Battle history is temporarily unavailable.',
        ),
      }));
    }
  };

  const resynchronizeBattle = async () => {
    try {
      const response = await getActiveBattle();
      if (response.data.battle) {
        hydrateBattle(response.data.battle, { resumed: true });
        return true;
      }
    } catch {
      // Preserve the actionable command error when recovery is unavailable.
    }
    return false;
  };

  const handleStart = async (pokemonId) => {
    if (acting) return;
    setActing(true);
    setSelectedPokemonId(pokemonId);
    setBattleError('');
    sound('battle');
    try {
      const { data } = await startBattle(pokemonId);
      hydrateBattle(data, { resumed: data.resumed });
      if (data.resumed) {
        notify({
          type: 'info',
          title: 'Battle resumed',
          message: 'Your existing arena session has been restored.',
        });
      }
    } catch (error) {
      const message = getRequestError(error, 'Failed to start battle');
      setBattleError(message);
      setLog([message]);
      notify({ type: 'error', title: 'Arena entry denied', message });
      sound('error');
    } finally {
      setActing(false);
      setSelectedPokemonId('');
    }
  };

  const handleMove = async (moveIndex) => {
    if (acting || phase !== 'fighting' || !battleId) return;
    setActing(true);
    setBattleError('');
    sound('battle');
    try {
      const { data } = await executeTurn(
        battleId,
        battleRevision,
        moveIndex,
      );
      const newLog = data.log.map((entry) =>
        formatTurnEntry(entry, data.player.name, data.enemy.name),
      );

      setLog((previous) => [...previous, ...newLog]);
      setTurnCount((current) => data.turn ?? current + 1);
      setBattleRevision(data.revision);
      setPlayer(data.player);
      setEnemy(data.enemy);
      triggerImpact(data.log);

      if (data.status === 'win' || data.status === 'loss') {
        setResult(data);
        setPhase('result');
        setResultOpen(true);

        if (data.status === 'win') {
          const messages = [
            `${data.enemy.name} fainted!`,
            `+${data.rewards.xp} Trainer XP · +${data.rewards.pokemonXp} Pokémon XP · +${data.rewards.coins} Coins`,
          ];
          if (data.evolution) {
            messages.push(`${data.evolution.from} evolved into ${data.evolution.to}!`);
          }
          setLog((previous) => [...previous, ...messages]);
          sound('reward');
          notify({
            type: 'success',
            title: 'Arena victory',
            message: `You earned ${data.rewards.xp} XP and ${data.rewards.coins} coins.`,
          });
        } else {
          setLog((previous) => [
            ...previous,
            `${data.player.name} fainted!`,
          ]);
          sound('error');
          notify({
            type: 'error',
            title: 'Battle lost',
            message: `${data.player.name} fought bravely and needs to recover.`,
          });
        }
        refreshUser().catch(() => {});
      }
    } catch (error) {
      const message = getRequestError(error, 'Turn failed');
      if (error.response?.status === 409 || !error.response) {
        await resynchronizeBattle();
      }
      setBattleError(message);
      setLog((previous) => [...previous, message]);
      notify({ type: 'error', title: 'Command interrupted', message });
      sound('error');
    } finally {
      setActing(false);
    }
  };

  const handleFlee = async () => {
    if (acting || phase !== 'fighting' || !battleId) return;
    setActing(true);
    setBattleError('');
    sound('click');
    try {
      const { data } = await fleeBattle(battleId, battleRevision);
      setBattleRevision(data.revision);
      setPlayer(data.player);
      setEnemy(data.enemy);
      setLog((previous) => [...previous, 'You fled from the battle!']);
      setResult(data);
      setPhase('result');
      setResultOpen(true);
    } catch (error) {
      const message = getRequestError(error, 'Failed to flee!');
      if (error.response?.status === 409 || !error.response) {
        await resynchronizeBattle();
      }
      setBattleError(message);
      setLog((previous) => [...previous, message]);
      notify({ type: 'error', title: 'Retreat failed', message });
      sound('error');
    } finally {
      setActing(false);
    }
  };

  const handleNewBattle = async () => {
    if (acting) return;
    setActing(true);
    sound('click');
    setBattleId('');
    setBattleRevision(0);
    setPhase('select');
    setPlayer(null);
    setEnemy(null);
    setLog([]);
    setResult(null);
    setBattleError('');
    setTurnCount(0);
    setResultOpen(false);
    setShowHistory(false);
    setImpactEffects([]);
    const [collectionResult, historyResult] = await Promise.allSettled([
      getCollection(),
      getBattleHistory(),
    ]);
    setResourceErrors((current) => ({
      ...current,
      active: '',
      collection:
        collectionResult.status === 'rejected'
          ? getRequestError(
              collectionResult.reason,
              'Your battle roster could not be refreshed.',
            )
          : '',
      history:
        historyResult.status === 'rejected'
          ? getRequestError(
              historyResult.reason,
              'Battle history is temporarily unavailable.',
            )
          : '',
    }));
    setCollection(
      collectionResult.status === 'fulfilled'
        ? collectionResult.value.data
        : [],
    );
    setHistory(
      historyResult.status === 'fulfilled' ? historyResult.value.data : [],
    );
    setActing(false);
  };

  if (loading) {
    return <LoadingScreen label="Opening the Obsidian Arena" />;
  }

  if (
    phase === 'select' &&
    (resourceErrors.active || resourceErrors.collection)
  ) {
    return (
      <PageTransition className="page-shell">
        <PageHeader
          eyebrow="Wild combat"
          title="The Obsidian Arena"
          description="The combat registry must synchronize before a challenger can enter."
        />
        <ErrorState
          message={resourceErrors.active || resourceErrors.collection}
          onRetry={loadArena}
        />
      </PageTransition>
    );
  }

  if (phase === 'select') {
    const alivePokemon = collection.filter(
      (pokemon) => pokemon.hp > 0 && !pokemon.listedForSale,
    );

    return (
      <PageTransition className="page-shell">
        <PageHeader
          eyebrow="Wild combat"
          title="The Obsidian Arena"
          description="Choose your vanguard, study their condition, and step into a living battlefield where every command matters."
          actions={
            <button
              type="button"
              onClick={() => {
                setShowHistory((current) => !current);
                sound('click');
              }}
              aria-pressed={showHistory}
              className="game-button game-button-secondary"
            >
              {showHistory ? <Swords size={16} /> : <History size={16} />}
              {showHistory ? 'Choose fighter' : 'Battle history'}
            </button>
          }
        />

        {battleError && (
          <div role="alert" className="mb-5 rounded-2xl border border-ember/25 bg-ember/10 px-4 py-3 text-sm text-rose-100">
            <div className="flex items-start gap-2.5">
              <Shield size={17} className="mt-0.5 shrink-0 text-ember" />
              <p>{battleError}</p>
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {showHistory ? (
            <motion.section
              key="history"
              aria-labelledby="battle-history-title"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <div className="mb-4 flex items-end justify-between">
                <div>
                  <p className="hud-label">Combat archive</p>
                  <h2 id="battle-history-title" className="section-title mt-1">Recent encounters</h2>
                </div>
                <span className="rounded-full border border-white/8 bg-white/5 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-text-muted">
                  {history.length} records
                </span>
              </div>
              <BattleHistoryPanel
                history={history}
                effectsEnabled={effectsEnabled}
                error={resourceErrors.history}
                onRetry={refreshHistory}
              />
            </motion.section>
          ) : (
            <motion.section
              key="selection"
              aria-labelledby="fighter-select-title"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <div className="mb-4 flex items-end justify-between">
                <div>
                  <p className="hud-label">Available roster</p>
                  <h2 id="fighter-select-title" className="section-title mt-1">Select your vanguard</h2>
                </div>
                <span className="flex items-center gap-1.5 rounded-full border border-leaf/15 bg-leaf/5 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-leaf">
                  <HeartPulse size={12} />
                  {alivePokemon.length} battle-ready
                </span>
              </div>

              {alivePokemon.length === 0 ? (
                <EmptyState
                  title="No battle-ready Pokémon"
                  message="No unlisted companion is ready. Heal fainted allies or recall a marketplace listing before returning."
                  icon={HeartPulse}
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {alivePokemon.map((pokemon, index) => {
                    const hpPercent = pokemon.maxHp ? Math.max(0, Math.min(100, (pokemon.hp / pokemon.maxHp) * 100)) : 0;
                    const selected = selectedPokemonId === pokemon._id;
                    return (
                      <motion.button
                        key={pokemon._id}
                        type="button"
                        onClick={() => handleStart(pokemon._id)}
                        disabled={acting}
                        className="pokemon-card-premium glass-card-hover group relative min-h-64 overflow-hidden rounded-3xl border p-5 text-left disabled:cursor-wait disabled:opacity-55"
                        initial={effectsEnabled ? { opacity: 0, y: 16 } : false}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(index * 0.05, 0.3) }}
                        whileHover={effectsEnabled && !acting ? { y: -5 } : undefined}
                        aria-label={`Choose ${pokemon.name}, level ${pokemon.level}, ${pokemon.hp} of ${pokemon.maxHp} health`}
                      >
                        <div className="absolute right-[-3rem] top-[-4rem] h-44 w-44 rounded-full bg-violet/15 blur-3xl transition-colors group-hover:bg-cyan/20" />
                        <div className="relative flex items-start justify-between">
                          <span className="rounded-lg border border-gold/20 bg-gold/8 px-2.5 py-1 font-display text-[10px] font-bold text-gold">
                            LV. {pokemon.level}
                          </span>
                          <span className="grid h-8 w-8 place-items-center rounded-lg border border-white/8 bg-white/5 text-text-muted transition group-hover:border-cyan/30 group-hover:text-cyan">
                            {selected ? <Activity size={15} className="animate-pulse" /> : <ArrowRight size={15} />}
                          </span>
                        </div>

                        <PokemonImage
                          animated
                          src={pokemon.sprite}
                          alt=""
                          className="relative mx-auto h-32 w-32 object-contain drop-shadow-[0_18px_18px_rgba(0,0,0,.5)]"
                          animate={effectsEnabled && !acting ? { y: [0, -5, 0] } : undefined}
                          transition={{ duration: 3 + (index % 3) * 0.35, repeat: Infinity, ease: 'easeInOut' }}
                        />

                        <div className="relative">
                          <h3 className="truncate font-display text-lg font-bold capitalize text-white">
                            {pokemon.nickname || pokemon.name}
                          </h3>
                          <div className="mt-2 flex flex-wrap gap-1">
                            {pokemon.types?.map((type) => <TypeBadge key={type} type={type} compact />)}
                          </div>
                          <div className="mt-4">
                            <div className="mb-1.5 flex justify-between text-[10px] text-text-muted">
                              <span className="font-ui font-bold uppercase tracking-wider">Combat health</span>
                              <span className="font-mono">{pokemon.hp}/{pokemon.maxHp}</span>
                            </div>
                            <div className="progress-track">
                              <div
                                className={`progress-fill bg-gradient-to-r ${getHpGradient(hpPercent)}`}
                                style={{ width: `${hpPercent}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {selected && (
                          <div className="absolute inset-0 grid place-items-center bg-midnight/68 backdrop-blur-sm">
                            <div className="text-center">
                              <Activity size={28} className="mx-auto animate-pulse text-cyan" />
                              <p className="mt-3 font-ui text-xs font-bold uppercase tracking-[0.16em] text-white">
                                Entering arena
                              </p>
                            </div>
                          </div>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </PageTransition>
    );
  }

  const hitEnemy = impactEffects.some((effect) => effect.target === 'enemy');
  const hitPlayer = impactEffects.some((effect) => effect.target === 'player');
  const resultStyle = result ? getResultStyle(result.status) : null;
  const ResultIcon = resultStyle?.icon;

  return (
    <PageTransition className="page-shell">
      <PageHeader
        eyebrow="Live combat"
        title={`${player?.name || 'Vanguard'} vs ${enemy?.name || 'Challenger'}`}
        description="Read the field, choose your technique, and command the tempo of the encounter."
        actions={
          <div className="flex items-center gap-2 rounded-xl border border-ember/20 bg-ember/8 px-3 py-2">
            <span className={`h-2 w-2 rounded-full bg-ember shadow-[0_0_12px_rgba(255,73,108,.9)] ${phase === 'fighting' ? 'animate-pulse' : ''}`} />
            <div>
              <p className="hud-label">Arena state</p>
              <p className="text-xs font-semibold text-white">{phase === 'fighting' ? 'Combat active' : 'Encounter complete'}</p>
            </div>
          </div>
        }
      />

      {battleError && (
        <div role="alert" className="mb-5 rounded-2xl border border-ember/25 bg-ember/10 px-4 py-3 text-sm text-rose-100">
          <div className="flex items-start gap-2.5">
            <Shield size={17} className="mt-0.5 shrink-0 text-ember" />
            <p>{battleError}</p>
          </div>
        </div>
      )}

      <section
        className={`relative min-h-[36rem] overflow-hidden rounded-[2rem] border border-cyan/15 shadow-[0_40px_110px_rgba(0,0,0,.54)] sm:min-h-[40rem] lg:min-h-[43rem] ${
          cameraShake && effectsEnabled ? 'battle-shake' : ''
        }`}
        aria-label="Battlefield"
        aria-busy={acting}
      >
        <ArenaAtmosphere effectsEnabled={effectsEnabled} />

        <div className="absolute inset-x-0 top-0 z-30 flex items-center justify-between border-b border-white/7 bg-midnight/35 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-2">
            <Swords size={15} className="text-ember" />
            <span className="font-ui text-[10px] font-bold uppercase tracking-[0.16em] text-slate-200">
              Server battle session
            </span>
          </div>
          <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.13em] text-text-muted">
            <Activity size={13} className="text-cyan" />
            Revision {battleRevision}
          </span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${phase}-${acting}-${turnCount}`}
            className="absolute left-1/2 top-16 z-30 -translate-x-1/2 whitespace-nowrap rounded-full border border-cyan/20 bg-midnight/78 px-4 py-2 font-ui text-[10px] font-bold uppercase tracking-[0.16em] text-cyan shadow-[0_0_24px_rgba(35,230,255,.12)] backdrop-blur-lg sm:px-5 sm:text-xs"
            initial={{ opacity: 0, y: -12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
          >
            {phase === 'result'
              ? `Encounter ${result?.status === 'win' ? 'won' : 'ended'}`
              : acting
                ? `Resolving turn ${turnCount + 1}`
                : `Turn ${turnCount + 1} · Choose a move`}
          </motion.div>
        </AnimatePresence>

        <div className="absolute left-3 top-28 z-20 sm:left-7 sm:top-32">
          <CombatantHud pokemon={enemy} side="enemy" effectsEnabled={effectsEnabled} />
        </div>

        <motion.div
          className="absolute right-[-1rem] top-[36%] z-10 -translate-y-1/2 sm:right-[6%] sm:top-[38%]"
          animate={
            hitEnemy && effectsEnabled
              ? { x: [0, 13, -10, 6, 0], filter: ['brightness(1)', 'brightness(2.2)', 'brightness(1)'] }
              : enemy?.hp > 0 && effectsEnabled
                ? { y: [0, -7, 0] }
                : undefined
          }
          transition={
            hitEnemy
              ? { duration: 0.36 }
              : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
          }
        >
          <PokemonImage
            src={enemy?.sprite}
            alt={enemy?.name}
            className={`h-44 w-44 object-contain drop-shadow-[0_25px_22px_rgba(0,0,0,.62)] sm:h-56 sm:w-56 lg:h-64 lg:w-64 ${
              enemy?.hp <= 0 ? 'grayscale opacity-30' : ''
            }`}
          />
        </motion.div>

        <motion.div
          className="absolute bottom-[14%] left-[-1.5rem] z-10 sm:bottom-[12%] sm:left-[6%]"
          animate={
            hitPlayer && effectsEnabled
              ? { x: [0, -13, 10, -6, 0], filter: ['brightness(1)', 'brightness(2.1)', 'brightness(1)'] }
              : player?.hp > 0 && effectsEnabled
                ? { y: [0, -6, 0] }
                : undefined
          }
          transition={
            hitPlayer
              ? { duration: 0.36 }
              : { duration: 3.1, repeat: Infinity, ease: 'easeInOut' }
          }
        >
          <PokemonImage
            src={player?.spriteback || player?.sprite}
            alt={player?.name}
            className={`h-48 w-48 object-contain drop-shadow-[0_25px_22px_rgba(0,0,0,.68)] sm:h-60 sm:w-60 lg:h-72 lg:w-72 ${
              player?.hp <= 0 ? 'grayscale opacity-30' : ''
            }`}
          />
        </motion.div>

        <div className="absolute bottom-4 right-3 z-20 sm:bottom-7 sm:right-7">
          <CombatantHud pokemon={player} side="player" effectsEnabled={effectsEnabled} />
        </div>

        <AnimatePresence>
          {impactEffects.map((effect) => (
            <motion.div
              key={effect.id}
              className={`pointer-events-none absolute z-40 ${
                effect.target === 'enemy'
                  ? 'right-[20%] top-[35%]'
                  : 'bottom-[34%] left-[23%]'
              }`}
              initial={{ opacity: 0, y: 18, scale: 0.6 }}
              animate={{ opacity: [0, 1, 1, 0], y: [18, -8, -35, -62], scale: [0.6, 1.25, 1, 0.86] }}
              exit={{ opacity: 0 }}
              transition={{ duration: effectsEnabled ? 1 : 0.01, ease: 'easeOut' }}
              aria-hidden="true"
            >
              <p className="font-display text-3xl font-bold text-white drop-shadow-[0_3px_12px_rgba(255,73,108,.95)] sm:text-4xl">
                -{effect.damage}
              </p>
              <p className="mt-0.5 text-center font-ui text-[9px] font-bold uppercase tracking-wider text-rose-200">
                {effect.move}
              </p>
            </motion.div>
          ))}
        </AnimatePresence>

        <AnimatePresence>
          {impactEffects.length > 0 && (
            <motion.div
              className="pointer-events-none absolute inset-0 z-30 bg-white"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.2, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: effectsEnabled ? 0.24 : 0.01 }}
              aria-hidden="true"
            />
          )}
        </AnimatePresence>
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(18rem,.65fr)]">
        <section className="glass-panel rounded-3xl p-4 sm:p-5" aria-labelledby="combat-command-title">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="hud-label">Tactical console</p>
              <h2 id="combat-command-title" className="section-title mt-1">
                {phase === 'fighting' ? 'Issue a command' : 'Encounter resolved'}
              </h2>
            </div>
            {phase === 'fighting' && (
              <span className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-bold uppercase tracking-wider ${
                acting
                  ? 'border-gold/20 bg-gold/8 text-gold'
                  : 'border-leaf/20 bg-leaf/8 text-leaf'
              }`}>
                <Activity size={12} className={acting ? 'animate-pulse' : ''} />
                {acting ? 'Resolving' : 'Your move'}
              </span>
            )}
          </div>

          {phase === 'fighting' ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                {player?.moves?.map((move, index) => (
                  <motion.button
                    key={`${move.name}-${index}`}
                    type="button"
                    onClick={() => handleMove(index)}
                    disabled={acting || move.currentPp <= 0}
                    whileHover={
                      effectsEnabled && !acting && move.currentPp > 0
                        ? { y: -3 }
                        : undefined
                    }
                    whileTap={
                      effectsEnabled && !acting && move.currentPp > 0
                        ? { scale: 0.98 }
                        : undefined
                    }
                    className="glass-card glass-card-hover group min-h-28 rounded-2xl p-4 text-left disabled:cursor-not-allowed disabled:opacity-45"
                    aria-label={`Use ${move.name}, ${move.type} type, ${move.power} power, ${move.currentPp} of ${move.maxPp} PP remaining`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-xl border border-cyan/15 bg-cyan/5 text-cyan transition group-hover:border-cyan/35 group-hover:bg-cyan/10">
                        <Zap size={17} />
                      </span>
                      <span className="text-right">
                        <span className="block font-display text-xl font-bold text-white">{move.power}</span>
                        <span className="hud-label">Power</span>
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <span className="truncate font-display text-sm font-bold capitalize text-white">{move.name}</span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono text-[10px] ${
                            move.currentPp > 0 ? 'text-cyan' : 'text-ember'
                          }`}
                        >
                          PP {move.currentPp}/{move.maxPp}
                        </span>
                        <TypeBadge type={move.type} compact />
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleFlee}
                disabled={acting}
                className="game-button game-button-danger mt-3 w-full"
              >
                <Footprints size={16} />
                Tactical retreat
              </button>
            </>
          ) : (
            <div className={`rounded-2xl border p-5 text-center ${resultStyle?.border} ${resultStyle?.background}`}>
              {ResultIcon && <ResultIcon size={28} className={`mx-auto ${resultStyle.text}`} />}
              <h3 className={`mt-3 font-display text-xl font-bold ${resultStyle?.text}`}>{resultStyle?.label}</h3>
              <p className="mt-2 text-sm text-text-muted">
                {result?.status === 'win'
                  ? 'The arena recognizes your command.'
                  : result?.status === 'loss'
                    ? 'Recover, adapt, and return stronger.'
                    : 'Your team withdrew from the encounter.'}
              </p>
              <button type="button" onClick={handleNewBattle} disabled={acting} className="game-button mt-5 w-full">
                <RotateCcw size={16} />
                Return to roster
              </button>
            </div>
          )}
        </section>

        <section className="glass-panel flex min-h-80 flex-col overflow-hidden rounded-3xl" aria-labelledby="battle-log-title">
          <div className="flex items-center justify-between border-b border-white/7 px-4 py-4">
            <div>
              <p className="hud-label">Live telemetry</p>
              <h2 id="battle-log-title" className="mt-1 font-display text-sm font-bold text-white">
                Battle Log
              </h2>
            </div>
            <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-text-muted">
              <Zap size={12} className="text-cyan" />
              Turn {turnCount}
            </span>
          </div>
          <div
            ref={logRef}
            className="max-h-[26rem] min-h-64 flex-1 space-y-2 overflow-y-auto p-4"
            aria-live="polite"
          >
            {log.map((entry, index) => (
              <motion.div
                key={`${index}-${entry}`}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                className={`flex gap-2.5 rounded-xl border px-3 py-2.5 ${
                  index === log.length - 1
                    ? 'border-cyan/15 bg-cyan/5 text-white'
                    : 'border-white/5 bg-white/[0.025] text-text-muted'
                }`}
              >
                <span className="mt-0.5 font-mono text-[9px] text-cyan">{String(index + 1).padStart(2, '0')}</span>
                <p className="text-[11px] leading-relaxed">{entry}</p>
              </motion.div>
            ))}
          </div>
        </section>
      </div>

      <GameModal
        open={resultOpen && phase === 'result'}
        onClose={() => setResultOpen(false)}
        title={result?.status === 'win' ? 'Victory secured' : result?.status === 'loss' ? 'Battle concluded' : 'Retreat confirmed'}
        description="The encounter has been committed to your combat archive."
        footer={
          <button type="button" onClick={handleNewBattle} disabled={acting} className="game-button w-full">
            <RotateCcw size={16} />
            Return to roster
          </button>
        }
      >
        <div className="text-center">
          {resultStyle && ResultIcon && (
            <motion.div
              className={`mx-auto grid h-24 w-24 place-items-center rounded-3xl border ${resultStyle.border} ${resultStyle.background} ${resultStyle.text}`}
              initial={{ scale: 0.6, rotate: -10 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 18 }}
            >
              <ResultIcon size={44} />
            </motion.div>
          )}
          <p className="eyebrow mt-5 justify-center before:hidden">Combat outcome</p>
          <h3 className={`mt-2 font-display text-3xl font-bold ${resultStyle?.text}`}>
            {resultStyle?.label}
          </h3>

          {result?.status === 'win' && result.rewards && (
            <div className="mt-6 grid grid-cols-3 gap-2">
              <div className="rounded-2xl border border-cyan/15 bg-cyan/5 p-3">
                <Sparkles size={17} className="mx-auto text-cyan" />
                <p className="mt-2 font-display text-lg font-bold text-white">+{result.rewards.xp}</p>
                <p className="hud-label mt-1">Trainer XP</p>
              </div>
              <div className="rounded-2xl border border-violet/15 bg-violet/5 p-3">
                <Medal size={17} className="mx-auto text-violet" />
                <p className="mt-2 font-display text-lg font-bold text-white">+{result.rewards.pokemonXp}</p>
                <p className="hud-label mt-1">Pokémon XP</p>
              </div>
              <div className="rounded-2xl border border-gold/15 bg-gold/5 p-3">
                <Coins size={17} className="mx-auto text-gold" />
                <p className="mt-2 font-display text-lg font-bold text-white">+{result.rewards.coins}</p>
                <p className="hud-label mt-1">Coins</p>
              </div>
            </div>
          )}

          {result?.evolution && (
            <motion.div
              className="mt-5 rounded-2xl border border-gold/25 bg-gradient-to-r from-gold/8 via-violet/10 to-cyan/8 p-4"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
            >
              <Crown size={21} className="mx-auto text-gold" />
              <p className="mt-2 font-display text-sm font-bold capitalize text-gold">
                {result.evolution.from} evolved into {result.evolution.to}
              </p>
            </motion.div>
          )}
        </div>
      </GameModal>
    </PageTransition>
  );
}
