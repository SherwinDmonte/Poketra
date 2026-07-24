import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Clock3,
  Crown,
  Dna,
  Edit3,
  Gauge,
  HeartPulse,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import GameModal from '../components/GameModal';
import LoadingScreen from '../components/LoadingScreen';
import PageTransition from '../components/PageTransition';
import PokemonImage from '../components/PokemonImage';
import { ErrorState } from '../components/StatePanel';
import TypeBadge from '../components/TypeBadge';
import useUI from '../hooks/useUI';
import { getDisplayName, getFieldTier, getGeneration } from '../utils/pokemon';
import {
  getEvolutionChain,
  getPokemonById,
  updatePokemonNickname,
} from '../services/pokemonService';

const TYPE_ACCENTS = {
  normal: { rgb: '148, 163, 184', label: 'Silver' },
  fire: { rgb: '249, 115, 22', label: 'Ember' },
  water: { rgb: '14, 165, 233', label: 'Tide' },
  grass: { rgb: '16, 185, 129', label: 'Verdant' },
  electric: { rgb: '250, 204, 21', label: 'Volt' },
  ice: { rgb: '34, 211, 238', label: 'Frost' },
  fighting: { rgb: '225, 29, 72', label: 'Valor' },
  poison: { rgb: '168, 85, 247', label: 'Venom' },
  ground: { rgb: '217, 119, 6', label: 'Terra' },
  flying: { rgb: '96, 165, 250', label: 'Zephyr' },
  psychic: { rgb: '236, 72, 153', label: 'Astral' },
  bug: { rgb: '132, 204, 22', label: 'Wildwood' },
  rock: { rgb: '180, 83, 9', label: 'Stone' },
  ghost: { rgb: '124, 58, 237', label: 'Wraith' },
  dragon: { rgb: '99, 102, 241', label: 'Draconic' },
  dark: { rgb: '100, 116, 139', label: 'Umbral' },
  steel: { rgb: '148, 163, 184', label: 'Alloy' },
  fairy: { rgb: '244, 114, 182', label: 'Fae' },
};

const FIELD_TIER_LABELS = {
  common: 'Common field tier',
  uncommon: 'Uncommon field tier',
  rare: 'Rare field tier',
  epic: 'Epic field tier',
  legendary: 'Legendary field tier',
};

export default function PokemonDetail() {
  const { id } = useParams();
  const [pokemon, setPokemon] = useState(null);
  const [evoChain, setEvoChain] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [evolutionUnavailable, setEvolutionUnavailable] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [nicknameInput, setNicknameInput] = useState('');
  const [renaming, setRenaming] = useState(false);
  const requestId = useRef(0);
  const { effectsEnabled, notify, sound } = useUI();

  const loadPokemon = useCallback(async () => {
    const activeRequest = ++requestId.current;
    setLoading(true);
    setError('');
    setEvolutionUnavailable(false);

    const [pokemonResult, evolutionResult] = await Promise.allSettled([
      getPokemonById(id),
      getEvolutionChain(id),
    ]);

    if (activeRequest !== requestId.current) return;

    if (pokemonResult.status === 'rejected') {
      setPokemon(null);
      setEvoChain(null);
      setError(
        pokemonResult.reason?.response?.data?.message ||
          'This companion record could not be recovered from the Pokédex archive.',
      );
      setLoading(false);
      return;
    }

    setPokemon(pokemonResult.value.data);
    if (evolutionResult.status === 'fulfilled') {
      setEvoChain(evolutionResult.value.data);
    } else {
      setEvoChain(null);
      setEvolutionUnavailable(true);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    loadPokemon();
    return () => {
      requestId.current += 1;
    };
  }, [loadPokemon]);

  const openRename = () => {
    setNicknameInput(pokemon?.nickname || '');
    setRenameOpen(true);
    sound('click');
  };

  const handleRename = async () => {
    if (!pokemon || renaming) return;

    setRenaming(true);
    try {
      const { data } = await updatePokemonNickname(pokemon._id, nicknameInput);
      setPokemon((current) => ({ ...current, nickname: data.nickname }));
      setRenameOpen(false);
      notify({
        type: 'success',
        title: data.nickname ? 'Nickname saved' : 'Nickname cleared',
        message: data.nickname
          ? `${pokemon.name} is now known as ${data.nickname}.`
          : `${pokemon.name} now uses its species name.`,
      });
    } catch (renameError) {
      notify({
        type: 'error',
        title: 'Rename failed',
        message:
          renameError.response?.data?.message ||
          'This companion could not be renamed.',
      });
    } finally {
      setRenaming(false);
    }
  };

  if (loading) {
    return <LoadingScreen label="Opening species archive" />;
  }

  if (error || !pokemon) {
    return (
      <PageTransition className="page-shell">
        <div className="mb-5">
          <Link
            to="/collection"
            className="inline-flex items-center gap-2 font-ui text-xs font-bold uppercase tracking-wider text-text-muted transition hover:text-cyan"
          >
            <ArrowLeft size={15} />
            Back to Pokédex vault
          </Link>
        </div>
        <ErrorState
          title="Companion record unavailable"
          message={error || 'This Pokémon could not be found in your collection.'}
          onRetry={loadPokemon}
        />
      </PageTransition>
    );
  }

  const mainType = pokemon.types?.[0] || 'normal';
  const accent = TYPE_ACCENTS[mainType] || TYPE_ACCENTS.normal;
  const fieldTier = getFieldTier(pokemon);
  const displayName = getDisplayName(pokemon);
  const hpPercent = getPercent(pokemon.hp, pokemon.maxHp);
  const xpForNext = Math.max(1, pokemon.level * 25);
  const xpPercent = getPercent(pokemon.xp, xpForNext);
  const statCeiling = Math.max(150, pokemon.attack, pokemon.defense, pokemon.speed);
  const combatIndex = Math.round(
    (pokemon.attack + pokemon.defense + pokemon.speed + pokemon.maxHp) / 4,
  );

  const stats = [
    {
      label: 'Vitality',
      value: pokemon.hp,
      detail: `${pokemon.hp} / ${pokemon.maxHp}`,
      percent: hpPercent,
      icon: HeartPulse,
      color: hpPercent > 50 ? 'from-leaf to-cyan' : hpPercent > 20 ? 'from-gold to-orange-400' : 'from-ember to-red-500',
    },
    {
      label: 'Attack',
      value: pokemon.attack,
      detail: pokemon.attack,
      percent: getPercent(pokemon.attack, statCeiling),
      icon: Swords,
      color: 'from-ember to-orange-400',
    },
    {
      label: 'Defense',
      value: pokemon.defense,
      detail: pokemon.defense,
      percent: getPercent(pokemon.defense, statCeiling),
      icon: Shield,
      color: 'from-ocean to-indigo-400',
    },
    {
      label: 'Speed',
      value: pokemon.speed,
      detail: pokemon.speed,
      percent: getPercent(pokemon.speed, statCeiling),
      icon: Zap,
      color: 'from-gold to-yellow-300',
    },
  ];

  return (
    <PageTransition className="page-shell">
      <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-2 text-xs">
        <Link
          to="/collection"
          className="inline-flex items-center gap-2 font-ui font-bold uppercase tracking-wider text-text-muted transition hover:text-cyan"
        >
          <ArrowLeft size={15} />
          Pokédex vault
        </Link>
        <ChevronRight size={13} className="text-white/20" aria-hidden="true" />
        <span className="truncate capitalize text-white/70">{displayName}</span>
      </nav>

      <section
        className={`rarity-${fieldTier} relative isolate overflow-hidden rounded-[2rem] border border-[rgba(var(--rarity),.3)] shadow-[0_30px_100px_rgba(0,0,0,.42)]`}
        style={{
          backgroundImage: `radial-gradient(circle at 76% 38%, rgba(${accent.rgb}, .3), transparent 30%), radial-gradient(circle at 16% 0%, rgba(var(--rarity), .13), transparent 38%), linear-gradient(135deg, rgba(18, 29, 48, .98), rgba(7, 11, 20, .96) 66%)`,
        }}
      >
        <div
          className="absolute inset-0 -z-10 opacity-30"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.04) 1px, transparent 1px)',
            backgroundSize: '42px 42px',
            maskImage: 'linear-gradient(to right, black, transparent 72%)',
          }}
        />
        <div className="noise" />
        <div className="absolute -right-24 -top-32 -z-10 h-96 w-96 rounded-full border-[54px] border-white/[0.025]" />
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[rgba(var(--rarity),.7)] to-transparent" />

        <div className="grid min-h-[31rem] items-center gap-8 p-6 sm:p-9 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,.9fr)] lg:p-12">
          <div className="relative z-10 order-2 lg:order-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(var(--rarity),.3)] bg-[rgba(var(--rarity),.1)] px-3 py-1.5 font-ui text-[10px] font-bold uppercase tracking-[0.16em] text-white/85">
                {fieldTier === 'legendary' ? <Crown size={12} /> : <Sparkles size={12} />}
                {FIELD_TIER_LABELS[fieldTier]}
              </span>
              {pokemon.isStarter && (
                <span className="rounded-full border border-gold/25 bg-gold/10 px-3 py-1.5 font-ui text-[10px] font-bold uppercase tracking-[0.16em] text-gold">
                  Bonded starter
                </span>
              )}
            </div>

            <p className="mt-6 font-ui text-xs font-bold uppercase tracking-[0.22em] text-text-muted">
              No. {String(pokemon.pokedexId).padStart(3, '0')} · Generation{' '}
              {getGeneration(pokemon.pokedexId)}
            </p>
            <h1 className="mt-2 break-words font-display text-4xl font-bold capitalize leading-none text-white sm:text-5xl lg:text-6xl">
              {displayName}
            </h1>
            <button
              type="button"
              onClick={openRename}
              disabled={pokemon.listedForSale}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.035] px-3 py-1.5 font-ui text-[10px] font-bold uppercase tracking-wider text-text-muted transition hover:border-cyan/25 hover:text-cyan disabled:cursor-not-allowed disabled:opacity-45"
              title={
                pokemon.listedForSale
                  ? 'Recall this companion from the marketplace before renaming it'
                  : 'Rename companion'
              }
            >
              <Edit3 size={13} />
              {pokemon.nickname ? 'Change nickname' : 'Add nickname'}
            </button>
            {pokemon.nickname && (
              <p className="mt-2 text-sm capitalize text-text-muted">
                Species designation: {pokemon.name}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-2">
              {pokemon.types?.map((type) => (
                <TypeBadge key={type} type={type} />
              ))}
            </div>

            <p className="mt-6 max-w-xl text-sm leading-7 text-[#aab9cc]">
              Registered at level {pokemon.level} with {pokemon.hp}/{pokemon.maxHp} vitality
              and {pokemon.moves?.length || 0} equipped combat techniques.
            </p>

            <div className="mt-7 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-3">
              <HeroMetric icon={Gauge} label="Level" value={pokemon.level} />
              <HeroMetric icon={Activity} label="Battle index" value={combatIndex} />
              <HeroMetric
                icon={Clock3}
                label="Bonded"
                value={formatCaptureDate(pokemon.caughtAt)}
                wide
              />
            </div>

            <div className="mt-7 max-w-xl">
              <div className="mb-2 flex items-end justify-between gap-4">
                <div>
                  <p className="hud-label">Ascension progress</p>
                  <p className="mt-1 text-sm font-semibold text-white">
                    {pokemon.xp.toLocaleString()} / {xpForNext.toLocaleString()} XP
                  </p>
                </div>
                <span className="font-display text-xs font-bold text-cyan">
                  {Math.round(xpPercent)}%
                </span>
              </div>
              <div className="progress-track !h-2.5">
                <motion.div
                  className="progress-fill"
                  initial={effectsEnabled ? { width: 0 } : false}
                  animate={{ width: `${xpPercent}%` }}
                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
            </div>
          </div>

          <div className="relative order-1 mx-auto flex min-h-64 w-full max-w-md items-center justify-center lg:order-2 lg:min-h-[27rem]">
            <motion.div
              className="absolute h-[76%] w-[76%] rounded-full border border-white/8"
              animate={effectsEnabled ? { rotate: 360 } : undefined}
              transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
            >
              <span
                className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{
                  background: `rgb(${accent.rgb})`,
                  boxShadow: `0 0 24px rgba(${accent.rgb}, .9)`,
                }}
              />
            </motion.div>
            <div
              className="absolute h-3/5 w-3/5 rounded-full blur-[55px]"
              style={{ background: `rgba(${accent.rgb}, .25)` }}
            />
            <div className="absolute bottom-[8%] h-[13%] w-[65%] rounded-[50%] bg-black/55 blur-xl" />
            <PokemonImage
              animated
              src={pokemon.sprite}
              alt={displayName}
              className="relative z-10 h-64 w-64 object-contain drop-shadow-[0_28px_24px_rgba(0,0,0,.56)] sm:h-80 sm:w-80 lg:h-[24rem] lg:w-[24rem]"
              animate={effectsEnabled ? { y: [0, -10, 0] } : { y: 0 }}
              transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
            />
            <span className="absolute bottom-1 right-1 rounded-2xl border border-white/10 bg-black/35 px-4 py-2 font-display text-xs font-bold uppercase tracking-[0.18em] text-white/65 backdrop-blur-md">
              Archive scan
            </span>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.08fr)_minmax(20rem,.92fr)]">
        <section className="glass-panel rounded-3xl p-5 sm:p-7" aria-labelledby="stats-title">
          <SectionHeading
            icon={Activity}
            eyebrow="Combat telemetry"
            title="Core attributes"
            id="stats-title"
          />

          <div className="mt-6 space-y-5">
            {stats.map((stat, index) => (
              <StatMeter
                key={stat.label}
                {...stat}
                index={index}
                effectsEnabled={effectsEnabled}
              />
            ))}
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 border-t border-white/7 pt-6">
            <div className="rounded-2xl border border-white/7 bg-black/15 p-4">
              <p className="hud-label">Current HP</p>
              <p
                className={`mt-1 font-display text-2xl font-bold ${
                  hpPercent > 50 ? 'text-leaf' : hpPercent > 20 ? 'text-gold' : 'text-ember'
                }`}
              >
                {Math.round(hpPercent)}%
              </p>
            </div>
            <div className="rounded-2xl border border-white/7 bg-black/15 p-4">
              <p className="hud-label">Move library</p>
              <p className="mt-1 font-display text-2xl font-bold text-cyan">
                {pokemon.moves?.length || 0}
              </p>
            </div>
          </div>
        </section>

        <section className="glass-panel rounded-3xl p-5 sm:p-7" aria-labelledby="profile-title">
          <SectionHeading
            icon={BookOpen}
            eyebrow="Archive dossier"
            title="Species profile"
            id="profile-title"
          />
          <dl className="mt-6 divide-y divide-white/7">
            <ProfileRow label="Species" value={pokemon.name} capitalize />
            <ProfileRow label="Primary affinity" value={mainType} capitalize />
            <ProfileRow
              label="Generation"
              value={`Generation ${getGeneration(pokemon.pokedexId)}`}
            />
            <ProfileRow label="Field tier" value={fieldTier} capitalize />
            <ProfileRow
              label="Trainer status"
              value={pokemon.isStarter ? 'Bonded starter' : 'Captured ally'}
            />
            <ProfileRow label="Archive number" value={`#${String(pokemon.pokedexId).padStart(3, '0')}`} />
          </dl>
        </section>
      </div>

      <section className="glass-panel mt-6 rounded-3xl p-5 sm:p-7" aria-labelledby="moves-title">
        <SectionHeading
          icon={Swords}
          eyebrow="Battle loadout"
          title="Equipped moves"
          id="moves-title"
        />

        {pokemon.moves?.length ? (
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {pokemon.moves.map((move, index) => (
              <motion.article
                key={`${move.name}-${index}`}
                initial={effectsEnabled ? { opacity: 0, y: 12 } : false}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: Math.min(index * 0.06, 0.24) }}
                className="glass-card glass-card-hover rounded-2xl p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="mb-3 flex items-center gap-2">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-white/8 bg-white/5 text-cyan">
                        <Swords size={15} aria-hidden="true" />
                      </span>
                      <h3 className="truncate font-display text-sm font-bold capitalize text-white">
                        {move.name}
                      </h3>
                    </div>
                    <TypeBadge type={move.type || 'normal'} compact />
                  </div>
                  <div className="text-right">
                    <p className="font-display text-2xl font-bold text-white">
                      {move.power ?? 0}
                    </p>
                    <p className="hud-label">Power</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-white/7 pt-3 text-xs text-text-muted">
                  <span>Technique {String(index + 1).padStart(2, '0')}</span>
                  <span className="font-ui font-bold uppercase tracking-wider">
                    Base PP {move.pp ?? '—'}
                  </span>
                </div>
              </motion.article>
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-white/10 bg-black/15 px-6 py-10 text-center text-sm text-text-muted">
            No combat techniques are registered for this companion.
          </div>
        )}
      </section>

      <section
        className="glass-panel mt-6 overflow-hidden rounded-3xl p-5 sm:p-7"
        aria-labelledby="evolution-title"
      >
        <SectionHeading
          icon={Dna}
          eyebrow="Lineage analysis"
          title="Evolution paths"
          id="evolution-title"
        />

        {evolutionUnavailable ? (
          <div className="mt-6 rounded-2xl border border-gold/20 bg-gold/8 px-5 py-4 text-sm text-gold-light">
            Lineage data is temporarily unavailable. Your companion record is otherwise intact.
          </div>
        ) : evoChain?.hasEvolution && evoChain.chain?.length > 1 ? (
          <EvolutionTimeline
            chain={evoChain.chain}
            currentPokedexId={pokemon.pokedexId}
            effectsEnabled={effectsEnabled}
          />
        ) : (
          <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-white/10 bg-black/15 px-6 py-10 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl border border-violet/20 bg-violet/10 text-violet">
              <Dna size={24} aria-hidden="true" />
            </span>
            <p className="mt-4 font-display font-bold text-white">Final known form</p>
            <p className="mt-1 max-w-md text-sm text-text-muted">
              No additional evolution stages are registered for this species.
            </p>
          </div>
        )}
      </section>

      <GameModal
        open={renameOpen}
        onClose={() => !renaming && setRenameOpen(false)}
        title="Rename companion"
        description="Nicknames are saved to your trainer archive and appear throughout the game."
        footer={
          <div className="flex gap-3">
            <button
              type="button"
              className="game-button game-button-secondary flex-1"
              onClick={() => setRenameOpen(false)}
              disabled={renaming}
            >
              Cancel
            </button>
            <button
              type="button"
              className="game-button flex-1"
              onClick={handleRename}
              disabled={renaming || nicknameInput.trim().length > 20}
            >
              {renaming ? 'Saving…' : nicknameInput.trim() ? 'Save nickname' : 'Use species name'}
            </button>
          </div>
        }
      >
        <label className="block">
          <span className="hud-label">Nickname</span>
          <input
            type="text"
            value={nicknameInput}
            onChange={(event) => setNicknameInput(event.target.value)}
            maxLength={20}
            autoFocus
            className="game-input mt-2 w-full"
            placeholder={pokemon.name}
          />
          <span className="mt-2 block text-right text-xs text-text-muted">
            {nicknameInput.trim().length}/20
          </span>
        </label>
      </GameModal>
    </PageTransition>
  );
}

function HeroMetric({ icon: Icon, label, value, wide = false }) {
  return (
    <div
      className={`rounded-2xl border border-white/8 bg-black/20 p-3.5 backdrop-blur-sm ${
        wide ? 'col-span-2 sm:col-span-1' : ''
      }`}
    >
      <Icon size={15} className="mb-2 text-cyan" aria-hidden="true" />
      <p className="hud-label">{label}</p>
      <p className="mt-1 truncate font-display text-sm font-bold text-white">{value}</p>
    </div>
  );
}

function SectionHeading({ icon: Icon, eyebrow, title, id }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-cyan/15 bg-cyan/8 text-cyan">
        <Icon size={19} aria-hidden="true" />
      </span>
      <div>
        <p className="hud-label">{eyebrow}</p>
        <h2 id={id} className="section-title mt-0.5 text-white">
          {title}
        </h2>
      </div>
    </div>
  );
}

function StatMeter({
  label,
  value,
  detail,
  percent,
  icon: Icon,
  color,
  index,
  effectsEnabled,
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-4">
        <span className="flex items-center gap-2 text-sm font-semibold text-white">
          <Icon size={15} className="text-text-muted" aria-hidden="true" />
          {label}
        </span>
        <span className="font-display text-sm font-bold text-white">{detail}</span>
      </div>
      <div
        className="progress-track !h-2.5"
        role="progressbar"
        aria-label={`${label}: ${value}`}
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow={Math.round(percent)}
      >
        <motion.div
          className={`h-full rounded-full bg-gradient-to-r ${color} shadow-[0_0_18px_rgba(35,230,255,.18)]`}
          initial={effectsEnabled ? { width: 0 } : false}
          whileInView={{ width: `${percent}%` }}
          viewport={{ once: true }}
          transition={{ duration: 0.65, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  );
}

function ProfileRow({ label, value, capitalize = false }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <dt className="text-sm text-text-muted">{label}</dt>
      <dd className={`text-right font-ui text-sm font-bold text-white ${capitalize ? 'capitalize' : ''}`}>
        {value}
      </dd>
    </div>
  );
}

function EvolutionTimeline({ chain, currentPokedexId, effectsEnabled }) {
  const currentStage = chain.find((stage) => stage.pokedexId === currentPokedexId);

  return (
    <ol className="mt-7 grid gap-3 md:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]" aria-label="Evolution stages">
      {chain.map((stage, index) => {
        const isCurrent = stage.pokedexId === currentPokedexId;
        const isPast = Boolean(
          currentStage?.path?.includes(stage.pokedexId) && !isCurrent,
        );

        return (
          <motion.li
            key={`${stage.pokedexId}-${index}`}
            initial={effectsEnabled ? { opacity: 0, x: -10 } : false}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: index * 0.1 }}
            className="relative flex min-w-0 items-stretch"
          >
            <div
              aria-current={isCurrent ? 'step' : undefined}
              className={`relative flex w-full flex-col items-center overflow-hidden rounded-2xl border p-4 text-center ${
                isCurrent
                  ? 'border-cyan/45 bg-cyan/10 shadow-[0_0_28px_rgba(35,230,255,.1)]'
                  : 'border-white/8 bg-black/15'
              }`}
            >
              {isCurrent && (
                <span className="absolute right-2 top-2 rounded-full bg-cyan px-2 py-0.5 font-ui text-[9px] font-bold uppercase tracking-wider text-midnight">
                  Current
                </span>
              )}
              <div className="relative mt-3 flex h-24 w-24 items-center justify-center rounded-full border border-white/7 bg-white/[0.035]">
                <div className={`absolute inset-3 rounded-full blur-xl ${isCurrent ? 'bg-cyan/15' : 'bg-violet/8'}`} />
                {stage.sprite ? (
                  <PokemonImage
                    src={stage.sprite}
                    alt={stage.name}
                    loading="lazy"
                    className={`relative h-20 w-20 object-contain drop-shadow-lg ${
                      !isCurrent && !isPast ? 'saturate-50' : ''
                    }`}
                  />
                ) : (
                  <Dna size={28} className="relative text-white/20" aria-hidden="true" />
                )}
              </div>
              <p className="mt-3 font-display text-sm font-bold capitalize text-white">
                {stage.name}
              </p>
              <p className="mt-1 font-ui text-[10px] font-bold uppercase tracking-wider text-text-muted">
                {formatEvolutionRequirement(stage)}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-1">
                {stage.types?.map((type) => (
                  <TypeBadge key={type} type={type} compact />
                ))}
              </div>
            </div>

          </motion.li>
        );
      })}
    </ol>
  );
}

function formatEvolutionRequirement(stage) {
  if (!stage.parentPokedexId) return 'Origin form';

  const formatName = (value) => value?.replaceAll('-', ' ');
  const qualifiers = [];
  if (stage.minLevel) qualifiers.push(`Lv. ${stage.minLevel}`);
  if (stage.item) qualifiers.push(`Use ${formatName(stage.item)}`);
  if (stage.heldItem) qualifiers.push(`Hold ${formatName(stage.heldItem)}`);
  if (stage.minHappiness !== null) qualifiers.push(`Happiness ${stage.minHappiness}+`);
  if (stage.minBeauty !== null) qualifiers.push(`Beauty ${stage.minBeauty}+`);
  if (stage.minAffection !== null) qualifiers.push(`Affection ${stage.minAffection}+`);
  if (stage.knownMove) qualifiers.push(`Know ${formatName(stage.knownMove)}`);
  if (stage.knownMoveType) qualifiers.push(`Know ${formatName(stage.knownMoveType)} move`);
  if (stage.timeOfDay) qualifiers.push(formatName(stage.timeOfDay));
  if (stage.location) qualifiers.push(`At ${formatName(stage.location)}`);
  if (stage.needsOverworldRain) qualifiers.push('During rain');
  if (stage.partySpecies) qualifiers.push(`Party has ${formatName(stage.partySpecies)}`);
  if (stage.partyType) qualifiers.push(`Party has ${formatName(stage.partyType)} type`);
  if (stage.tradeSpecies) qualifiers.push(`Trade for ${formatName(stage.tradeSpecies)}`);
  if (stage.trigger === 'trade' && !stage.tradeSpecies) qualifiers.push('Trade');
  if (stage.turnUpsideDown) qualifiers.push('Special orientation');

  return qualifiers.length
    ? qualifiers.join(' · ')
    : formatName(stage.trigger) || 'Special evolution';
}

function getPercent(value, max) {
  if (!max || max <= 0) return 0;
  return Math.min(100, Math.max(0, (value / max) * 100));
}

function formatCaptureDate(value) {
  if (!value) return 'Unknown';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}
