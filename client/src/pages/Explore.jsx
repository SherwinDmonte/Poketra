import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Binoculars,
  Check,
  Coins,
  Footprints,
  Heart,
  Map,
  Moon,
  Package,
  RotateCcw,
  Shield,
  Sparkles,
  Sun,
  Wind,
  Zap,
} from 'lucide-react';
import {
  getActiveEncounter,
  getEncounter,
  catchPokemon,
  runFromEncounter,
  weakenPokemon,
} from '../services/wildService';
import { getInventory } from '../services/shopService';
import { useAuth } from '../context/AuthContext';
import PageTransition from '../components/PageTransition';
import PageHeader from '../components/PageHeader';
import LoadingScreen from '../components/LoadingScreen';
import GameModal from '../components/GameModal';
import PokemonImage from '../components/PokemonImage';
import TypeBadge from '../components/TypeBadge';
import { ErrorState } from '../components/StatePanel';
import useUI from '../hooks/useUI';

const BALLS = [
  {
    key: 'pokeball',
    name: 'Poké Ball',
    bonus: '+0',
    description: 'Standard capture gear',
    shell: 'from-red-500 to-rose-700',
    glow: 'shadow-[0_0_24px_rgba(244,63,94,.24)]',
  },
  {
    key: 'greatball',
    name: 'Great Ball',
    bonus: '+20',
    description: 'Improved capture odds',
    shell: 'from-blue-400 to-blue-700',
    glow: 'shadow-[0_0_24px_rgba(59,130,246,.25)]',
  },
  {
    key: 'ultraball',
    name: 'Ultra Ball',
    bonus: '+40',
    description: 'Elite capture gear',
    shell: 'from-amber-300 to-amber-600',
    glow: 'shadow-[0_0_24px_rgba(251,191,36,.25)]',
  },
];

const TYPE_AURAS = {
  grass: 'rgba(45,226,166,.28)',
  fire: 'rgba(255,73,108,.3)',
  water: 'rgba(57,184,255,.3)',
  electric: 'rgba(248,191,75,.3)',
  poison: 'rgba(168,85,247,.3)',
  psychic: 'rgba(236,72,153,.3)',
  ice: 'rgba(35,230,255,.28)',
  ghost: 'rgba(139,92,246,.32)',
  dragon: 'rgba(99,102,241,.32)',
  fairy: 'rgba(244,114,182,.28)',
  normal: 'rgba(148,163,184,.24)',
};

const GRASS_BLADES = Array.from({ length: 28 }, (_, index) => ({
  id: index,
  left: `${(index * 37) % 100}%`,
  height: `${34 + ((index * 19) % 54)}px`,
  delay: -((index * 0.17) % 2.4),
  duration: 2.2 + ((index * 13) % 15) / 10,
}));

const isNightTime = () => {
  const hour = new Date().getHours();
  return hour < 6 || hour >= 18;
};

const millisecondsUntilAmbienceChange = () => {
  const now = new Date();
  const nextChange = new Date(now);

  if (now.getHours() < 6) {
    nextChange.setHours(6, 0, 1, 0);
  } else if (now.getHours() < 18) {
    nextChange.setHours(18, 0, 1, 0);
  } else {
    nextChange.setDate(nextChange.getDate() + 1);
    nextChange.setHours(6, 0, 1, 0);
  }

  return Math.max(1000, nextChange.getTime() - now.getTime());
};

function getHpColor(percent) {
  if (percent > 50) return 'from-emerald-400 to-leaf';
  if (percent > 20) return 'from-amber-300 to-gold';
  return 'from-rose-400 to-ember';
}

function CaptureBall({ ball, active = false }) {
  return (
    <span
      aria-hidden="true"
      className={`relative block h-11 w-11 shrink-0 rounded-full border-2 border-white/30 bg-gradient-to-b ${ball.shell} ${ball.glow} ${
        active ? 'animate-pulse' : ''
      }`}
    >
      <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 bg-[#08101d]" />
      <span className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#08101d] bg-slate-100" />
    </span>
  );
}

function WildernessEnvironment({ isNight, effectsEnabled }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className={`absolute inset-0 ${
          isNight
            ? 'bg-[linear-gradient(180deg,#071329_0%,#0b1d2d_48%,#10271f_100%)]'
            : 'bg-[linear-gradient(180deg,#183b59_0%,#28566a_42%,#173a2d_100%)]'
        }`}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(96,219,255,.18),transparent_34%),linear-gradient(0deg,rgba(2,8,14,.74),transparent_58%)]" />

      <motion.div
        className={`absolute right-[10%] top-10 h-20 w-20 rounded-full ${
          isNight
            ? 'bg-slate-100 shadow-[0_0_70px_rgba(210,230,255,.38)]'
            : 'bg-amber-100 shadow-[0_0_80px_rgba(255,212,123,.42)]'
        }`}
        animate={effectsEnabled ? { y: [0, -7, 0], opacity: [0.82, 1, 0.82] } : undefined}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      >
        {isNight && <span className="absolute left-3 top-4 h-4 w-4 rounded-full bg-slate-300/45" />}
        {isNight && <span className="absolute bottom-4 right-4 h-6 w-6 rounded-full bg-slate-300/35" />}
      </motion.div>

      <div
        className="absolute bottom-[29%] left-[-10%] h-[42%] w-[58%] bg-[#10283a]/80"
        style={{ clipPath: 'polygon(0 100%, 14% 60%, 28% 74%, 49% 25%, 67% 67%, 81% 42%, 100% 100%)' }}
      />
      <div
        className="absolute bottom-[28%] right-[-8%] h-[34%] w-[58%] bg-[#0c2430]/90"
        style={{ clipPath: 'polygon(0 100%, 18% 50%, 35% 70%, 53% 19%, 74% 65%, 88% 42%, 100% 100%)' }}
      />
      <div className="absolute inset-x-0 bottom-0 h-[38%] bg-[linear-gradient(180deg,rgba(16,67,47,.7),rgba(4,18,17,.98))]" />
      <div className="absolute bottom-[12%] left-1/2 h-[38%] w-[34%] -translate-x-1/2 rounded-[50%] border-x border-cyan/10 bg-[linear-gradient(180deg,rgba(75,113,93,.42),rgba(16,35,30,.12))] blur-[1px]" />

      {GRASS_BLADES.map((blade) => (
        <motion.span
          key={blade.id}
          className="absolute bottom-0 w-[3px] origin-bottom rounded-full bg-gradient-to-t from-emerald-950 via-emerald-700 to-emerald-300/80"
          style={{ left: blade.left, height: blade.height }}
          animate={effectsEnabled ? { rotate: [-4, 5, -4] } : undefined}
          transition={{
            duration: blade.duration,
            delay: blade.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}

      <motion.div
        className="absolute left-[-20%] top-[27%] h-24 w-[72%] rounded-full bg-cyan-100/8 blur-2xl"
        animate={effectsEnabled ? { x: ['-8%', '70%', '-8%'], opacity: [0.12, 0.3, 0.12] } : undefined}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute bottom-[20%] right-[-25%] h-28 w-[78%] rounded-full bg-slate-100/10 blur-3xl"
        animate={effectsEnabled ? { x: ['10%', '-78%', '10%'], opacity: [0.1, 0.27, 0.1] } : undefined}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      />
      <div className="noise" />
    </div>
  );
}

export default function Explore() {
  const [wild, setWild] = useState(null);
  const [encounterId, setEncounterId] = useState('');
  const [inventory, setInventory] = useState(null);
  const [phase, setPhase] = useState('idle');
  const [log, setLog] = useState([]);
  const [result, setResult] = useState(null);
  const [selectedBall, setSelectedBall] = useState('pokeball');
  const [shakeAnim, setShakeAnim] = useState(false);
  const [acting, setActing] = useState(false);
  const [inventoryLoading, setInventoryLoading] = useState(true);
  const [encounterLoading, setEncounterLoading] = useState(true);
  const [inventoryError, setInventoryError] = useState('');
  const [actionError, setActionError] = useState('');
  const [rewardOpen, setRewardOpen] = useState(false);
  const [isNight, setIsNight] = useState(isNightTime);
  const { refreshUser, updateUser } = useAuth();
  const { effectsEnabled, notify, sound } = useUI();

  useEffect(() => {
    let timer;

    const scheduleUpdate = () => {
      setIsNight(isNightTime());
      timer = window.setTimeout(scheduleUpdate, millisecondsUntilAmbienceChange());
    };

    scheduleUpdate();
    return () => window.clearTimeout(timer);
  }, []);

  const loadInventory = useCallback(async () => {
    setInventoryLoading(true);
    setInventoryError('');
    try {
      const { data } = await getInventory();
      setInventory(data);
    } catch (error) {
      setInventoryError(error.response?.data?.message || 'Your expedition pack could not be loaded.');
    } finally {
      setInventoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const loadActiveEncounter = useCallback(async () => {
    setEncounterLoading(true);
    try {
      const { data } = await getActiveEncounter();
      if (data?.encounterId) {
        setEncounterId(data.encounterId);
        setWild(data);
        setPhase('encounter');
        setLog([`Resumed the trail of wild ${data.name} (Lv.${data.level}).`]);
      }
    } catch (error) {
      setActionError(
        error.response?.data?.message || 'The previous wild encounter could not be restored.',
      );
    } finally {
      setEncounterLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActiveEncounter();
  }, [loadActiveEncounter]);

  const handleExplore = async () => {
    if (acting) return;
    setActing(true);
    setPhase('searching');
    setLog([]);
    setResult(null);
    setWild(null);
    setEncounterId('');
    setActionError('');
    setRewardOpen(false);
    sound('click');

    await new Promise((resolve) => window.setTimeout(resolve, 1500));

    try {
      const { data } = await getEncounter();
      setEncounterId(data.encounterId);
      setWild(data);
      setPhase('encounter');
      setLog([`A wild ${data.name} appeared! (Lv.${data.level})`]);
      sound('battle');
    } catch (error) {
      const message = error.response?.data?.message || 'Nothing found... Try again!';
      setPhase('idle');
      setActionError(message);
      setLog([message]);
      notify({ type: 'error', title: 'Trail went cold', message });
    } finally {
      setActing(false);
    }
  };

  const handleCatch = async (ballType) => {
    if (!wild || !encounterId || acting) return;
    setActing(true);
    setSelectedBall(ballType);
    setPhase('catching');
    setActionError('');
    const ballName = BALLS.find((ball) => ball.key === ballType)?.name || 'Ball';
    setLog((previous) => [...previous, `You threw a ${ballName}...`]);
    setShakeAnim(true);
    sound('battle');

    await new Promise((resolve) => window.setTimeout(resolve, 1800));
    setShakeAnim(false);

    try {
      const { data } = await catchPokemon(encounterId, ballType);
      setInventory(data.inventory);

      if (data.caught) {
        setEncounterId('');
        setPhase('caught');
        setResult(data);
        setRewardOpen(true);
        setLog((previous) => [
          ...previous,
          `Gotcha! ${wild.name} was caught!`,
          `+${data.rewards.xp} XP · +${data.rewards.coins} Coins`,
        ]);
        sound('reward');
        notify({
          type: 'success',
          title: `${wild.name} captured`,
          message: `Expedition rewards: ${data.rewards.xp} XP and ${data.rewards.coins} coins.`,
        });
        updateUser(data.user);
        try {
          await refreshUser();
        } catch {
          // Capture already succeeded and the response carries authoritative
          // progression totals, so a follow-up profile refresh is non-fatal.
        }
      } else if (data.fled) {
        setEncounterId('');
        setPhase('fled');
        setLog((previous) => [
          ...previous,
          `The ball missed! (${data.catchChance}% chance)`,
          `${wild.name} fled!`,
        ]);
        sound('error');
      } else {
        setPhase('encounter');
        setLog((previous) => [
          ...previous,
          `Almost had it! (${data.catchChance}% chance, rolled ${data.roll})`,
        ]);
      }
    } catch (error) {
      const message = error.response?.data?.message || 'Capture attempt failed!';
      if (error.response?.status === 404) {
        setEncounterId('');
        setWild(null);
        setPhase('idle');
      } else {
        setPhase('encounter');
      }
      setActionError(message);
      setLog((previous) => [...previous, message]);
      notify({ type: 'error', title: 'Capture failed', message });
    } finally {
      setShakeAnim(false);
      setActing(false);
    }
  };

  const handleWeaken = async () => {
    if (!wild || !encounterId || acting) return;
    setActing(true);
    setActionError('');
    setLog((previous) => [...previous, 'You threw a rock at the wild Pokémon!']);
    sound('battle');

    try {
      const { data } = await weakenPokemon(encounterId);
      if (data.fled) {
        setEncounterId('');
        setPhase('fled');
        setLog((previous) => [...previous, `Dealt ${data.damage} damage but ${wild.name} fled!`]);
        sound('error');
      } else {
        setWild((previous) => ({ ...previous, hp: data.hp }));
        setLog((previous) => [
          ...previous,
          `Hit for ${data.damage} damage! HP: ${data.hp}/${data.maxHp}`,
        ]);
      }
    } catch (error) {
      const message = error.response?.data?.message || 'The weakening attempt failed!';
      if (error.response?.status === 404) {
        setEncounterId('');
        setWild(null);
        setPhase('idle');
      }
      setActionError(message);
      setLog((previous) => [...previous, message]);
      notify({ type: 'error', title: 'Action failed', message });
    } finally {
      setActing(false);
    }
  };

  const handleRun = async () => {
    if (!encounterId || acting) return;
    setActing(true);
    setActionError('');
    sound('click');
    try {
      await runFromEncounter(encounterId);
      setEncounterId('');
      setPhase('escaped');
      setLog((previous) => [...previous, 'Got away safely!']);
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to run!';
      if (error.response?.status === 404) {
        setEncounterId('');
        setWild(null);
        setPhase('idle');
      }
      setActionError(message);
      setLog((previous) => [...previous, message]);
      notify({ type: 'error', title: 'Escape blocked', message });
    } finally {
      setActing(false);
    }
  };

  if (inventoryLoading || encounterLoading) {
    return <LoadingScreen label="Packing expedition gear" />;
  }

  if (inventoryError && !inventory) {
    return (
      <PageTransition className="page-shell">
        <PageHeader
          eyebrow="Wilderness expedition"
          title="Explore the Shrouded Wilds"
          description="Your field pack must be ready before the expedition can begin."
        />
        <ErrorState message={inventoryError} onRetry={loadInventory} />
      </PageTransition>
    );
  }

  const hpPercent = wild?.maxHp
    ? Math.max(0, Math.min(100, (wild.hp / wild.maxHp) * 100))
    : 100;
  const primaryType = wild?.types?.[0] || 'normal';
  const aura = TYPE_AURAS[primaryType] || TYPE_AURAS.normal;
  const activeBall = BALLS.find((ball) => ball.key === selectedBall) || BALLS[0];
  const terminalPhase = ['caught', 'fled', 'escaped'].includes(phase);

  return (
    <PageTransition className="page-shell">
      <PageHeader
        eyebrow="Wilderness expedition"
        title="Explore the Shrouded Wilds"
        description="Follow the living trail, read the wind, and stay ready for a rare encounter beyond the veil."
        actions={
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-midnight/45 px-3 py-2">
            {isNight ? <Moon size={16} className="text-violet" /> : <Sun size={16} className="text-gold" />}
            <div>
              <p className="hud-label">Local ambience</p>
              <p className="text-xs font-semibold text-white">{isNight ? 'Nightfall' : 'Daylight'}</p>
            </div>
          </div>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 space-y-5">
          <section
            className={`relative min-h-[32rem] overflow-hidden rounded-[2rem] border border-cyan/15 shadow-[0_35px_100px_rgba(0,0,0,.48)] sm:min-h-[36rem] ${
              acting ? 'cursor-wait' : ''
            }`}
            aria-live="polite"
            aria-busy={acting}
          >
            <WildernessEnvironment isNight={isNight} effectsEnabled={effectsEnabled} />

            <div className="relative z-10 flex items-center justify-between gap-3 border-b border-white/7 bg-midnight/25 px-4 py-3 backdrop-blur-sm sm:px-6">
              <div className="flex items-center gap-2 text-xs text-slate-200">
                <Map size={15} className="text-cyan" />
                <span className="font-ui font-bold uppercase tracking-[0.14em]">Wild scan · Generations I–III</span>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.13em] text-text-muted">
                <Sparkles size={14} className="text-leaf" />
                Random encounter pool
              </div>
            </div>

            <AnimatePresence mode="wait">
              {phase === 'idle' && (
                <motion.div
                  key="idle"
                  className="relative z-10 flex min-h-[27rem] items-center justify-center px-5 py-12 text-center sm:min-h-[31rem]"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                >
                  <div className="max-w-md">
                    <motion.div
                      className="relative mx-auto mb-7 grid h-28 w-28 place-items-center rounded-full border border-cyan/20 bg-midnight/45 backdrop-blur-md"
                      animate={effectsEnabled ? { y: [0, -8, 0] } : undefined}
                      transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      <span className="absolute inset-2 rounded-full border border-dashed border-cyan/25" />
                      <Binoculars size={42} className="text-cyan drop-shadow-[0_0_16px_rgba(35,230,255,.55)]" />
                    </motion.div>
                    <p className="eyebrow justify-center before:hidden">Uncharted trail</p>
                    <h2 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
                      The grass is moving.
                    </h2>
                    <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-slate-300">
                      Something is watching from beyond the fog. Enter quietly and trace the disturbance.
                    </p>
                    <button
                      type="button"
                      onClick={handleExplore}
                      disabled={acting}
                      className="game-button mt-7 min-w-56"
                    >
                      <Footprints size={17} />
                      Begin tracking
                    </button>
                  </div>
                </motion.div>
              )}

              {phase === 'searching' && (
                <motion.div
                  key="searching"
                  className="relative z-10 flex min-h-[27rem] items-center justify-center px-5 py-12 text-center sm:min-h-[31rem]"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, scale: 1.04 }}
                >
                  <div>
                    <div className="relative mx-auto h-44 w-44">
                      {[0, 1, 2].map((ring) => (
                        <motion.span
                          key={ring}
                          className="absolute inset-0 rounded-full border border-cyan/35"
                          initial={{ scale: 0.35, opacity: 0.8 }}
                          animate={effectsEnabled ? { scale: 1.3, opacity: 0 } : { scale: 0.85, opacity: 0.5 }}
                          transition={{
                            duration: 2.1,
                            delay: ring * 0.55,
                            repeat: effectsEnabled ? Infinity : 0,
                            ease: 'easeOut',
                          }}
                        />
                      ))}
                      <motion.span
                        className="absolute inset-0 grid place-items-center"
                        animate={effectsEnabled ? { rotate: [0, 5, -5, 0] } : undefined}
                        transition={{ duration: 1.4, repeat: Infinity }}
                      >
                        <Footprints size={52} className="text-cyan drop-shadow-[0_0_22px_rgba(35,230,255,.7)]" />
                      </motion.span>
                    </div>
                    <p className="eyebrow mt-2 justify-center before:hidden">Tracking signal</p>
                    <h2 className="mt-3 font-display text-2xl font-bold text-white">Reading the trail...</h2>
                    <p className="mt-2 text-sm text-slate-300">Stay still. The wilderness is answering.</p>
                  </div>
                </motion.div>
              )}

              {(phase === 'encounter' || phase === 'catching') && wild && (
                <motion.div
                  key={`wild-${wild.pokedexId}`}
                  className="relative z-10 flex min-h-[27rem] flex-col justify-end px-4 pb-5 pt-10 sm:min-h-[31rem] sm:px-7 sm:pb-7"
                  initial={{ opacity: 0, scale: 1.08 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5 }}
                >
                  <motion.div
                    className="pointer-events-none absolute left-1/2 top-[43%] h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
                    style={{ background: aura }}
                    animate={effectsEnabled ? { scale: [0.88, 1.12, 0.88], opacity: [0.55, 0.85, 0.55] } : undefined}
                    transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                  />

                  <div className="absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2">
                    <PokemonImage
                      animated
                      src={wild.sprite}
                      alt={wild.name}
                      className={`h-56 w-56 object-contain drop-shadow-[0_24px_24px_rgba(0,0,0,.58)] sm:h-64 sm:w-64 ${
                        shakeAnim ? 'brightness-110' : ''
                      }`}
                      initial={{ opacity: 0, y: -42, scale: 0.62 }}
                      animate={
                        shakeAnim && effectsEnabled
                          ? { x: [-8, 9, -7, 5, 0], y: [0, -5, 0], scale: [1, 1.04, 1] }
                          : effectsEnabled
                            ? { opacity: 1, y: [0, -7, 0], scale: 1 }
                            : { opacity: 1, y: 0, scale: 1 }
                      }
                      transition={
                        shakeAnim
                          ? { duration: 0.48, repeat: Infinity }
                          : { y: { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }, duration: 0.55 }
                      }
                    />
                    {phase === 'catching' && (
                      <motion.div
                        className="absolute left-1/2 top-1/2"
                        initial={{ x: -220, y: 150, scale: 0.4, rotate: -120 }}
                        animate={{ x: -20, y: 5, scale: [0.4, 1.15, 0.85], rotate: 360 }}
                        transition={{ duration: 0.85, ease: [0.2, 0.8, 0.2, 1] }}
                      >
                        <CaptureBall ball={activeBall} active />
                      </motion.div>
                    )}
                  </div>

                  <div className="relative grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                    <div className="rounded-2xl border border-white/12 bg-[#07101d]/78 p-4 shadow-2xl backdrop-blur-xl sm:max-w-md sm:p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="hud-label">Wild encounter</p>
                          <h2 className="mt-1 font-display text-2xl font-bold capitalize text-white">
                            {wild.name}
                          </h2>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {wild.types?.map((type) => <TypeBadge key={type} type={type} compact />)}
                          </div>
                        </div>
                        <span className="rounded-xl border border-gold/25 bg-gold/10 px-3 py-2 font-display text-xs font-bold text-gold">
                          LV. {wild.level}
                        </span>
                      </div>
                      <div className="mt-4">
                        <div className="mb-1.5 flex items-center justify-between text-[11px]">
                          <span className="flex items-center gap-1.5 font-ui font-bold uppercase tracking-[0.13em] text-text-muted">
                            <Heart size={12} /> Vitality
                          </span>
                          <span className="font-mono text-slate-200">
                            {wild.hp} / {wild.maxHp}
                          </span>
                        </div>
                        <div className="progress-track h-2">
                          <motion.div
                            className={`progress-fill bg-gradient-to-r ${getHpColor(hpPercent)}`}
                            initial={{ width: '100%' }}
                            animate={{ width: `${hpPercent}%` }}
                            transition={{ duration: effectsEnabled ? 0.65 : 0 }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-center gap-2 rounded-xl border border-ember/20 bg-ember/10 px-3 py-2 text-xs font-semibold text-rose-100 backdrop-blur-md">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-ember shadow-[0_0_12px_rgba(255,73,108,.9)]" />
                      {phase === 'catching' ? 'Capture in progress' : 'Target alert'}
                    </div>
                  </div>
                </motion.div>
              )}

              {terminalPhase && (
                <motion.div
                  key={phase}
                  className="relative z-10 flex min-h-[27rem] items-center justify-center px-5 py-12 text-center sm:min-h-[31rem]"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <div className="max-w-md rounded-3xl border border-white/12 bg-midnight/58 px-7 py-8 shadow-2xl backdrop-blur-xl">
                    <motion.div
                      className={`mx-auto grid h-20 w-20 place-items-center rounded-2xl border ${
                        phase === 'caught'
                          ? 'border-leaf/30 bg-leaf/10 text-leaf'
                          : 'border-violet/30 bg-violet/10 text-violet'
                      }`}
                      animate={effectsEnabled && phase === 'caught' ? { rotate: [0, -5, 5, 0], scale: [1, 1.08, 1] } : undefined}
                      transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 1.2 }}
                    >
                      {phase === 'caught' ? <Check size={38} /> : phase === 'fled' ? <Wind size={38} /> : <Footprints size={38} />}
                    </motion.div>
                    <p className="eyebrow mt-5 justify-center before:hidden">
                      {phase === 'caught' ? 'Capture secured' : 'Encounter closed'}
                    </p>
                    <h2 className="mt-3 font-display text-2xl font-bold capitalize text-white">
                      {phase === 'caught'
                        ? `${wild?.name} joined your team`
                        : phase === 'fled'
                          ? 'The trail vanished'
                          : 'You escaped safely'}
                    </h2>
                    <p className="mt-2 text-sm text-slate-300">
                      {phase === 'caught'
                        ? `Earned ${result?.rewards?.xp || 0} XP and ${result?.rewards?.coins || 0} coins.`
                        : phase === 'fled'
                          ? 'The wild Pokémon disappeared into the fog.'
                          : 'You withdrew before the encounter escalated.'}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {actionError && (
            <div role="alert" className="rounded-2xl border border-ember/25 bg-ember/10 px-4 py-3 text-sm text-rose-100">
              <div className="flex items-start gap-2.5">
                <Shield size={17} className="mt-0.5 shrink-0 text-ember" />
                <p>{actionError}</p>
              </div>
            </div>
          )}

          {phase === 'encounter' && wild && inventory && (
            <section className="glass-panel rounded-3xl p-4 sm:p-5" aria-labelledby="capture-tools-title">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="hud-label">Field command</p>
                  <h2 id="capture-tools-title" className="section-title mt-1">Choose your capture gear</h2>
                </div>
                <span className="hidden items-center gap-1.5 rounded-full border border-cyan/15 bg-cyan/5 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-cyan sm:flex">
                  <Package size={12} />
                  Pack synced
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                {BALLS.map((ball) => {
                  const count = Number(inventory[ball.key] || 0);
                  return (
                    <motion.button
                      key={ball.key}
                      type="button"
                      onClick={() => handleCatch(ball.key)}
                      disabled={acting || count === 0}
                      whileHover={effectsEnabled && count > 0 ? { y: -4 } : undefined}
                      whileTap={effectsEnabled && count > 0 ? { scale: 0.98 } : undefined}
                      className="glass-card glass-card-hover group rounded-2xl p-4 text-left disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label={`Throw ${ball.name}. ${count} remaining. Capture bonus ${ball.bonus}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <CaptureBall ball={ball} />
                        <span className="rounded-lg border border-white/8 bg-midnight/55 px-2 py-1 font-mono text-xs text-white">
                          ×{count}
                        </span>
                      </div>
                      <p className="mt-4 font-display text-sm font-bold text-white">{ball.name}</p>
                      <p className="mt-1 text-[11px] text-text-muted">{ball.description}</p>
                      <p className="mt-3 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-cyan">
                        <Zap size={11} />
                        {ball.bonus} catch bonus
                      </p>
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleWeaken}
                  disabled={acting}
                  className="game-button game-button-secondary"
                >
                  <Shield size={16} />
                  Weaken target
                </button>
                <button
                  type="button"
                  onClick={handleRun}
                  disabled={acting}
                  className="game-button game-button-danger"
                >
                  <Footprints size={16} />
                  Retreat
                </button>
              </div>
            </section>
          )}

          {terminalPhase && (
            <div className="grid gap-3 sm:grid-cols-2">
              <button type="button" onClick={handleExplore} disabled={acting} className="game-button">
                <RotateCcw size={16} />
                Search again
              </button>
              {phase === 'caught' && (
                <Link to="/collection" onClick={() => sound('click')} className="game-button game-button-secondary">
                  View collection
                  <ArrowRight size={16} />
                </Link>
              )}
            </div>
          )}
        </div>

        <aside className="space-y-5">
          <section className="glass-panel overflow-hidden rounded-3xl" aria-labelledby="field-log-title">
            <div className="flex items-center justify-between border-b border-white/7 px-4 py-4">
              <div>
                <p className="hud-label">Expedition feed</p>
                <h2 id="field-log-title" className="mt-1 font-display text-sm font-bold text-white">
                  Field Log
                </h2>
              </div>
              <span
                className={`flex items-center gap-2 font-ui text-[9px] font-bold uppercase tracking-wider ${
                  actionError
                    ? 'text-ember'
                    : acting
                      ? 'text-gold'
                      : 'text-leaf'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    actionError
                      ? 'bg-ember'
                      : acting
                        ? 'animate-pulse bg-gold'
                        : 'bg-leaf'
                  }`}
                  aria-hidden="true"
                />
                {actionError ? 'Attention' : acting ? 'Updating' : 'Ready'}
              </span>
            </div>
            <div className="min-h-48 space-y-3 p-4" aria-live="polite">
              {log.length === 0 ? (
                <div className="flex min-h-40 flex-col items-center justify-center text-center">
                  <Map size={26} className="text-slate-600" />
                  <p className="mt-3 text-xs leading-relaxed text-text-muted">
                    Trail events will be recorded here as the expedition unfolds.
                  </p>
                </div>
              ) : (
                log.map((entry, index) => (
                  <motion.div
                    key={`${index}-${entry}`}
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`flex gap-2.5 rounded-xl border px-3 py-2.5 ${
                      index === log.length - 1
                        ? 'border-cyan/15 bg-cyan/5 text-slate-100'
                        : 'border-white/5 bg-white/[0.025] text-text-muted'
                    }`}
                  >
                    <span className="mt-1 font-mono text-[10px] text-cyan">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <p className="text-xs leading-relaxed">{entry}</p>
                  </motion.div>
                ))
              )}
            </div>
          </section>

          <section className="glass-card rounded-3xl p-4">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl border border-leaf/20 bg-leaf/10 text-leaf">
                <Sparkles size={18} />
              </div>
              <div>
                <p className="hud-label">Scout advice</p>
                <p className="mt-1 text-xs font-semibold text-white">Lower HP improves capture odds.</p>
              </div>
            </div>
          </section>
        </aside>
      </div>

      <GameModal
        open={rewardOpen && phase === 'caught'}
        onClose={() => setRewardOpen(false)}
        title="Capture confirmed"
        description="The expedition archive has been updated."
        footer={
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setRewardOpen(false);
                handleExplore();
              }}
              disabled={acting}
              className="game-button"
            >
              <RotateCcw size={16} />
              Search again
            </button>
            <Link
              to="/collection"
              onClick={() => sound('click')}
              className="game-button game-button-secondary"
            >
              Collection
              <ArrowRight size={16} />
            </Link>
          </div>
        }
      >
        <div className="text-center">
          <motion.div
            className="relative mx-auto h-40 w-40"
            animate={effectsEnabled ? { y: [0, -6, 0] } : undefined}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <div className="absolute inset-4 rounded-full bg-leaf/20 blur-2xl" />
            <PokemonImage src={wild?.sprite} alt={wild?.name || 'Captured Pokémon'} className="relative h-full w-full object-contain" />
          </motion.div>
          <p className="eyebrow mt-2 justify-center before:hidden">New companion</p>
          <h3 className="mt-2 font-display text-2xl font-bold capitalize text-white">{wild?.name}</h3>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-cyan/15 bg-cyan/5 p-4">
              <Sparkles size={18} className="mx-auto text-cyan" />
              <p className="mt-2 font-display text-xl font-bold text-white">+{result?.rewards?.xp || 0}</p>
              <p className="hud-label mt-1">Trainer XP</p>
            </div>
            <div className="rounded-2xl border border-gold/15 bg-gold/5 p-4">
              <Coins size={18} className="mx-auto text-gold" />
              <p className="mt-2 font-display text-xl font-bold text-white">+{result?.rewards?.coins || 0}</p>
              <p className="hud-label mt-1">Coins</p>
            </div>
          </div>
        </div>
      </GameModal>
    </PageTransition>
  );
}
