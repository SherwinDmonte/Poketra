import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Droplets,
  Flame,
  HeartPulse,
  Leaf,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Wind,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import GameLogo from '../components/GameLogo';
import GameModal from '../components/GameModal';
import LoadingScreen from '../components/LoadingScreen';
import PokemonImage from '../components/PokemonImage';
import { useAuth } from '../context/AuthContext';
import useUI from '../hooks/useUI';
import { chooseStarter, getStarters } from '../services/pokemonService';

const ELEMENTS = {
  grass: {
    Icon: Leaf,
    title: 'Verdant',
    color: 'text-leaf',
    border: 'border-leaf/45',
    selectedBorder: 'border-leaf/75',
    tint: 'bg-leaf/10',
    glow: 'shadow-[0_24px_70px_rgba(45,226,166,.18),0_0_38px_rgba(45,226,166,.1)]',
    aura: 'from-leaf/25 via-emerald-500/8 to-transparent',
    bar: 'from-emerald-500 to-leaf',
    button: 'border-leaf/35 bg-leaf/10 text-leaf-light',
  },
  fire: {
    Icon: Flame,
    title: 'Ember',
    color: 'text-orange-400',
    border: 'border-orange-400/45',
    selectedBorder: 'border-orange-400/75',
    tint: 'bg-orange-400/10',
    glow: 'shadow-[0_24px_70px_rgba(249,115,22,.2),0_0_38px_rgba(255,73,108,.1)]',
    aura: 'from-orange-500/28 via-ember/8 to-transparent',
    bar: 'from-ember to-orange-400',
    button: 'border-orange-400/35 bg-orange-400/10 text-orange-200',
  },
  water: {
    Icon: Droplets,
    title: 'Tidal',
    color: 'text-cyan',
    border: 'border-cyan/45',
    selectedBorder: 'border-cyan/75',
    tint: 'bg-cyan/10',
    glow: 'shadow-[0_24px_70px_rgba(35,230,255,.18),0_0_38px_rgba(57,184,255,.1)]',
    aura: 'from-ocean/28 via-cyan/8 to-transparent',
    bar: 'from-ocean to-cyan',
    button: 'border-cyan/35 bg-cyan/10 text-cyan',
  },
};

const FALLBACK_ELEMENT = {
  Icon: Sparkles,
  title: 'Arcane',
  color: 'text-violet',
  border: 'border-violet/45',
  selectedBorder: 'border-violet/75',
  tint: 'bg-violet/10',
  glow: 'shadow-[0_24px_70px_rgba(139,92,246,.18)]',
  aura: 'from-violet/25 via-violet/5 to-transparent',
  bar: 'from-violet to-ocean',
  button: 'border-violet/35 bg-violet/10 text-violet-200',
};

const LORE = {
  bulbasaur: {
    number: '001',
    epithet: 'The steady heart',
    description: 'Patient and resilient. A balanced partner who grows stronger with every bond.',
  },
  charmander: {
    number: '004',
    epithet: 'The fearless spark',
    description: 'Bold and relentless. An offensive partner built for trainers who seize momentum.',
  },
  squirtle: {
    number: '007',
    epithet: 'The calm guardian',
    description: 'Composed and dependable. A defensive partner who turns pressure into opportunity.',
  },
};

const STAT_CONFIG = [
  { key: 'hp', label: 'Vitality', Icon: HeartPulse },
  { key: 'attack', label: 'Power', Icon: Swords },
  { key: 'defense', label: 'Guard', Icon: Shield },
  { key: 'speed', label: 'Agility', Icon: Wind },
];

const TYPE_GRADIENTS = {
  grass: 'from-emerald-500 to-leaf',
  poison: 'from-violet to-fuchsia-500',
  fire: 'from-ember to-orange-400',
  water: 'from-ocean to-cyan',
};

const toTitleCase = (value = '') => value.charAt(0).toUpperCase() + value.slice(1);

export default function StarterSelect() {
  const [starters, setStarters] = useState([]);
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [bonded, setBonded] = useState(false);
  const [error, setError] = useState('');
  const { refreshUser, updateUser } = useAuth();
  const { notify, sound } = useUI();
  const navigate = useNavigate();

  const selectedStarter = useMemo(
    () => starters.find((starter) => starter.name === selected),
    [selected, starters],
  );

  const loadStarters = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await getStarters();
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error('No companions are available');
      }
      setStarters(data);
    } catch {
      setError('The companion sanctuary could not be reached. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStarters();
  }, [loadStarters]);

  const handleSelect = (name) => {
    setSelected(name);
    setError('');
    sound('click');
  };

  const handleChoose = async () => {
    if (!selected || submitting) return;

    setSubmitting(true);
    setError('');
    try {
      await chooseStarter(selected);
      setBonded(true);
      sound('reward');
      notify({
        type: 'reward',
        title: 'A new bond begins',
        message: `${toTitleCase(selected)} has joined your adventure.`,
      });
      await new Promise((resolve) => window.setTimeout(resolve, 700));

      try {
        await refreshUser();
      } catch {
        // The starter write already succeeded. Keep the route gate in sync even
        // when the follow-up profile refresh is temporarily unavailable.
        updateUser({ starterChosen: true });
      }

      navigate('/dashboard', { replace: true });
    } catch (err) {
      const message =
        err.response?.data?.message || 'The bond could not be forged. Please try again.';
      setError(message);
      sound('error');
      notify({
        type: 'error',
        title: 'Bond interrupted',
        message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingScreen label="Opening the companion sanctuary" />;
  }

  if (error && starters.length === 0) {
    return (
      <main className="cinematic-backdrop relative flex min-h-screen items-center justify-center overflow-hidden px-4">
        <div className="noise" />
        <motion.div
          className="glass-panel relative z-10 w-full max-w-md rounded-3xl p-7 text-center sm:p-9"
          initial={{ opacity: 0, y: 22, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
        >
          <GameLogo to={null} className="mb-5 justify-center" priority />
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl border border-ember/25 bg-ember/[0.08] text-ember">
            <RefreshCw size={26} />
          </div>
          <p className="eyebrow mt-6 justify-center">Signal lost</p>
          <h1 className="mt-3 font-display text-2xl font-bold text-white">
            The sanctuary is quiet
          </h1>
          <p className="mt-3 text-sm leading-6 text-text-muted" role="alert">
            {error}
          </p>
          <button type="button" onClick={loadStarters} className="game-button mt-7 w-full">
            <RefreshCw size={16} />
            Reconnect
          </button>
        </motion.div>
      </main>
    );
  }

  return (
    <main className="cinematic-backdrop relative min-h-screen overflow-hidden bg-[#050913]">
      <div className="noise" />
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(3,7,14,.72),rgba(3,7,14,.52)_42%,rgba(3,7,14,.94)),radial-gradient(circle_at_50%_38%,rgba(35,230,255,.12),transparent_34rem)]"
        aria-hidden="true"
      />
      <motion.div
        className="pointer-events-none absolute left-[12%] top-[24%] h-2 w-2 rounded-full bg-leaf shadow-[0_0_30px_10px_rgba(45,226,166,.26)]"
        animate={{ y: [0, -26, 0], opacity: [0.25, 0.8, 0.25] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden="true"
      />
      <motion.div
        className="pointer-events-none absolute right-[13%] top-[18%] h-2.5 w-2.5 rounded-full bg-violet shadow-[0_0_34px_11px_rgba(139,92,246,.22)]"
        animate={{ y: [0, 20, 0], x: [0, -12, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto min-h-screen w-full max-w-[94rem] px-4 py-5 sm:px-7 lg:px-10">
        <header className="flex items-center justify-between">
          <GameLogo to={null} priority />
          <div className="hidden items-center gap-2 rounded-full border border-cyan/18 bg-[#08111f]/60 px-3 py-1.5 font-ui text-[9px] font-bold uppercase tracking-[0.14em] text-text-muted backdrop-blur-md sm:flex">
            <span className="status-dot" />
            Sanctuary channel · {String(starters.length).padStart(2, '0')} available
          </div>
        </header>

        <motion.section
          className="mx-auto mb-6 mt-8 max-w-3xl text-center sm:mb-8 sm:mt-10"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="eyebrow justify-center">The first bond</p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-[-0.05em] text-white sm:text-4xl lg:text-5xl">
            Choose your companion
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#9fb0c7] sm:text-base">
            Every legend begins with trust. Study their strengths, follow your instinct, and
            choose the partner who will cross the Rift beside you.
          </p>
        </motion.section>

        <AnimatePresence>
          {error && starters.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              role="alert"
              className="mx-auto mb-5 max-w-2xl rounded-xl border border-ember/30 bg-[#190d18]/80 px-4 py-3 text-center text-sm text-ember-light backdrop-blur-xl"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <div
          className="mx-auto grid w-full max-w-[82rem] grid-cols-1 gap-4 md:grid-cols-3 md:gap-3 lg:gap-5"
          role="radiogroup"
          aria-label="Available starter companions"
        >
          {starters.map((starter, index) => {
            const mainType = starter.types?.[0] || '';
            const element = ELEMENTS[mainType] || FALLBACK_ELEMENT;
            const ElementIcon = element.Icon;
            const lore = LORE[starter.name] || {
              number: String(starter.pokedexId || '').padStart(3, '0'),
              epithet: 'The unknown ally',
              description: 'A mysterious partner ready to begin a new adventure.',
            };
            const isSelected = selected === starter.name;

            return (
              <motion.button
                key={starter.name}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={`Choose ${starter.name}`}
                onClick={() => handleSelect(starter.name)}
                initial={{ opacity: 0, y: 30 }}
                animate={{
                  opacity: 1,
                  y: isSelected ? -5 : 0,
                  scale: isSelected ? 1.025 : 1,
                }}
                transition={{
                  opacity: { duration: 0.45, delay: index * 0.08 },
                  y: { type: 'spring', stiffness: 300, damping: 24 },
                  scale: { type: 'spring', stiffness: 300, damping: 24 },
                }}
                whileHover={{ y: -6 }}
                whileTap={{ scale: 0.985 }}
                className={`group relative overflow-hidden rounded-[1.6rem] border bg-[linear-gradient(145deg,rgba(18,28,45,.94),rgba(7,13,24,.92))] p-4 text-left backdrop-blur-xl transition-colors sm:p-5 ${
                  isSelected
                    ? `${element.selectedBorder} ${element.glow}`
                    : `${element.border} border-opacity-30 shadow-[0_18px_55px_rgba(0,0,0,.3)] hover:border-opacity-70`
                }`}
              >
                <div
                  className={`pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b ${element.aura}`}
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute inset-0 opacity-[0.035] [background-image:linear-gradient(rgba(255,255,255,.5)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.5)_1px,transparent_1px)] [background-size:28px_28px]"
                  aria-hidden="true"
                />

                <div className="relative flex items-start justify-between">
                  <div
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-ui text-[9px] font-bold uppercase tracking-[0.13em] ${element.button}`}
                  >
                    <ElementIcon size={12} />
                    {element.title} affinity
                  </div>
                  <span className="font-display text-sm font-bold text-white/20">#{lore.number}</span>
                </div>

                <div className="relative mx-auto mt-1 flex h-36 items-center justify-center sm:h-40 lg:h-36 xl:h-44">
                  <motion.div
                    className={`absolute h-28 w-28 rounded-full ${element.tint} blur-2xl sm:h-32 sm:w-32`}
                    animate={
                      isSelected
                        ? { scale: [0.9, 1.12, 0.9], opacity: [0.42, 0.8, 0.42] }
                        : { scale: [0.9, 1.02, 0.9], opacity: [0.25, 0.45, 0.25] }
                    }
                    transition={{ duration: isSelected ? 2.2 : 4, repeat: Infinity }}
                    aria-hidden="true"
                  />
                  <PokemonImage
                    animated
                    src={starter.sprite}
                    alt={`${toTitleCase(starter.name)} starter`}
                    className="relative z-10 h-32 w-32 object-contain drop-shadow-[0_16px_18px_rgba(0,0,0,.45)] sm:h-36 sm:w-36 xl:h-40 xl:w-40"
                    animate={isSelected ? { y: [0, -7, 0] } : { y: [0, -3, 0] }}
                    transition={{
                      duration: isSelected ? 2 : 3.6,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    loading="eager"
                  />
                </div>

                <div className="relative">
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className={`font-ui text-[9px] font-bold uppercase tracking-[0.15em] ${element.color}`}>
                        {lore.epithet}
                      </p>
                      <h2 className="mt-0.5 font-display text-2xl font-bold capitalize tracking-[-0.035em] text-white">
                        {starter.name}
                      </h2>
                    </div>
                    <div className="flex gap-1.5">
                      {(starter.types || []).map((type) => (
                        <span
                          key={type}
                          className={`type-chip bg-gradient-to-r ${
                            TYPE_GRADIENTS[type] || 'from-slate-500 to-slate-400'
                          }`}
                        >
                          {type}
                        </span>
                      ))}
                    </div>
                  </div>

                  <p className="mt-3 min-h-12 text-xs leading-5 text-[#8fa1b9]">
                    {lore.description}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-white/8 pt-4">
                    {STAT_CONFIG.map(({ key, label, Icon }) => {
                      const value = starter.stats?.[key] ?? 0;
                      const width = Math.min(100, Math.max(8, (value / 110) * 100));
                      return (
                        <div key={key}>
                          <div className="mb-1.5 flex items-center gap-1.5">
                            <Icon size={11} className={element.color} />
                            <span className="font-ui text-[8px] font-bold uppercase tracking-[0.1em] text-text-muted">
                              {label}
                            </span>
                            <span className="ml-auto font-mono text-[9px] font-bold text-white">
                              {value}
                            </span>
                          </div>
                          <div className="h-1 overflow-hidden rounded-full bg-white/7">
                            <motion.div
                              className={`h-full rounded-full bg-gradient-to-r ${element.bar}`}
                              initial={{ width: 0 }}
                              animate={{ width: `${width}%` }}
                              transition={{ duration: 0.7, delay: 0.25 + index * 0.08 }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div
                    className={`mt-4 flex h-9 items-center justify-center gap-2 rounded-xl border font-ui text-[10px] font-bold uppercase tracking-[0.14em] transition ${
                      isSelected
                        ? `${element.button} shadow-[inset_0_1px_0_rgba(255,255,255,.06)]`
                        : 'border-white/8 bg-white/[0.025] text-[#74869e] group-hover:border-white/15 group-hover:text-white'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check size={14} />
                        Chosen companion
                      </>
                    ) : (
                      <>
                        Inspect bond
                        <ArrowRight size={13} />
                      </>
                    )}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        <motion.div
          className="mx-auto mt-6 flex max-w-2xl flex-col items-center gap-3 pb-7 sm:mt-7 sm:flex-row sm:justify-center"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.38 }}
        >
          <p className="text-center text-xs text-text-muted sm:text-right">
            {selectedStarter ? (
              <>
                Ready to begin with{' '}
                <span className="font-semibold capitalize text-white">{selectedStarter.name}</span>?
              </>
            ) : (
              'Study each companion before making your choice.'
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              setConfirmOpen(true);
              sound('click');
            }}
            disabled={!selectedStarter}
            className="game-button w-full shrink-0 sm:w-auto sm:min-w-[12.5rem]"
          >
            {selectedStarter ? (
              <>
                Forge this bond
                <ArrowRight size={16} />
              </>
            ) : (
              'Choose a companion'
            )}
          </button>
        </motion.div>
      </div>

      <GameModal
        open={confirmOpen}
        onClose={() => {
          if (!submitting && !bonded) setConfirmOpen(false);
        }}
        title={bonded ? 'Bond forged' : 'Confirm your companion'}
        description={
          bonded
            ? 'Your adventure is ready to begin.'
            : 'This choice begins your first trainer bond and cannot be repeated.'
        }
        width="max-w-md"
        footer={
          !bonded && (
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                disabled={submitting}
                className="game-button game-button-secondary"
              >
                Look again
              </button>
              <button
                type="button"
                onClick={handleChoose}
                disabled={submitting}
                className="game-button"
              >
                {submitting ? (
                  <>
                    <span
                      className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white"
                      aria-hidden="true"
                    />
                    Forging bond
                  </>
                ) : (
                  <>
                    Begin together
                    <Sparkles size={16} />
                  </>
                )}
              </button>
            </div>
          )
        }
      >
        {bonded ? (
          <motion.div
            className="py-5 text-center"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <motion.div
              className="mx-auto grid h-20 w-20 place-items-center rounded-full border border-leaf/35 bg-leaf/10 text-leaf shadow-[0_0_40px_rgba(45,226,166,.18)]"
              initial={{ scale: 0.7 }}
              animate={{ scale: [0.7, 1.08, 1] }}
              transition={{ duration: 0.48 }}
            >
              <Check size={34} strokeWidth={2.5} />
            </motion.div>
            <p className="mt-5 font-display text-xl font-bold capitalize text-white">
              {selected} chose you, too.
            </p>
            <p className="mt-2 text-sm text-text-muted">Entering your trainer command center…</p>
          </motion.div>
        ) : (
          <div>
            {selectedStarter && (() => {
              const element = ELEMENTS[selectedStarter.types?.[0]] || FALLBACK_ELEMENT;
              return (
                <div className="flex items-center gap-4 rounded-2xl border border-white/9 bg-[#07101d]/65 p-4">
                  <div className={`relative grid h-24 w-24 shrink-0 place-items-center rounded-2xl ${element.tint}`}>
                    <div className={`absolute inset-2 rounded-full ${element.tint} blur-xl`} />
                    <PokemonImage
                      src={selectedStarter.sprite}
                      alt=""
                      className="relative z-10 h-24 w-24 object-contain drop-shadow-lg"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className={`font-ui text-[9px] font-bold uppercase tracking-[0.15em] ${element.color}`}>
                      {LORE[selectedStarter.name]?.epithet || 'Chosen companion'}
                    </p>
                    <p className="mt-1 truncate font-display text-2xl font-bold capitalize text-white">
                      {selectedStarter.name}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-text-muted">
                      Level 5 · Ready for the first expedition
                    </p>
                  </div>
                </div>
              );
            })()}

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-ember/30 bg-ember/[0.08] px-4 py-3 text-sm text-ember-light"
              >
                {error}
              </p>
            )}

            <div className="mt-5 flex items-start gap-3 text-xs leading-5 text-text-muted">
              <Shield size={15} className="mt-0.5 shrink-0 text-cyan" />
              <p>
                Your companion will join your collection as a level 5 starter. You can train,
                battle, and evolve together as your bond grows.
              </p>
            </div>
          </div>
        )}
      </GameModal>
    </main>
  );
}
