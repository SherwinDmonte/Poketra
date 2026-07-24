import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Archive,
  ArrowDownAZ,
  Crown,
  Filter,
  Layers3,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import PageTransition from '../components/PageTransition';
import PokemonCard from '../components/PokemonCard';
import { EmptyState, ErrorState } from '../components/StatePanel';
import useUI from '../hooks/useUI';
import { getFieldTier, getGeneration } from '../utils/pokemon';
import { getCollection } from '../services/pokemonService';

const INITIAL_VISIBLE = 12;
const REVEAL_STEP = 8;

const LEVEL_FILTERS = {
  all: () => true,
  rookie: (pokemon) => pokemon.level <= 15,
  trained: (pokemon) => pokemon.level >= 16 && pokemon.level <= 35,
  veteran: (pokemon) => pokemon.level >= 36 && pokemon.level <= 60,
  elite: (pokemon) => pokemon.level >= 61,
};

const SORTERS = {
  dex: (a, b) => a.pokedexId - b.pokedexId,
  'name-asc': (a, b) => a.name.localeCompare(b.name),
  'level-desc': (a, b) => b.level - a.level,
  'level-asc': (a, b) => a.level - b.level,
  recent: (a, b) => new Date(b.caughtAt || 0) - new Date(a.caughtAt || 0),
};

const FILTER_DEFAULTS = {
  search: '',
  type: 'all',
  generation: 'all',
  rarity: 'all',
  level: 'all',
  sort: 'dex',
};

export default function Collection() {
  const [pokemon, setPokemon] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState(FILTER_DEFAULTS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const { effectsEnabled, sound } = useUI();

  const loadCollection = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const { data } = await getCollection();
      setPokemon(Array.isArray(data) ? data : []);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'The Pokédex vault could not be synchronized. Check your connection and try again.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCollection();
  }, [loadCollection]);

  const typeOptions = useMemo(
    () =>
      [...new Set(pokemon.flatMap((entry) => entry.types || []))].sort((a, b) =>
        a.localeCompare(b),
      ),
    [pokemon],
  );

  const generationOptions = useMemo(
    () =>
      [...new Set(pokemon.map((entry) => getGeneration(entry.pokedexId)))].sort(
        (a, b) => a - b,
      ),
    [pokemon],
  );

  const filteredPokemon = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    const levelMatcher = LEVEL_FILTERS[filters.level] || LEVEL_FILTERS.all;
    const sorter = SORTERS[filters.sort] || SORTERS.dex;

    return pokemon
      .filter((entry) => {
        const matchesSearch =
          !query ||
          entry.name.toLowerCase().includes(query) ||
          entry.nickname?.toLowerCase().includes(query) ||
          String(entry.pokedexId).includes(query);
        const matchesType =
          filters.type === 'all' || entry.types?.includes(filters.type);
        const matchesGeneration =
          filters.generation === 'all' ||
          getGeneration(entry.pokedexId) === Number(filters.generation);
        const matchesRarity =
          filters.rarity === 'all' || getFieldTier(entry) === filters.rarity;

        return (
          matchesSearch &&
          matchesType &&
          matchesGeneration &&
          matchesRarity &&
          levelMatcher(entry)
        );
      })
      .sort(sorter);
  }, [filters, pokemon]);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE);
  }, [
    filters.search,
    filters.type,
    filters.generation,
    filters.rarity,
    filters.level,
    filters.sort,
  ]);

  const visiblePokemon = filteredPokemon.slice(0, visibleCount);
  const hasMore = visiblePokemon.length < filteredPokemon.length;
  const activeFilterCount = ['type', 'generation', 'rarity', 'level'].filter(
    (key) => filters[key] !== 'all',
  ).length;

  const metrics = useMemo(() => {
    const rareCount = pokemon.filter((entry) =>
      ['rare', 'epic', 'legendary'].includes(getFieldTier(entry)),
    ).length;
    const averageLevel = pokemon.length
      ? Math.round(
          pokemon.reduce((total, entry) => total + entry.level, 0) / pokemon.length,
        )
      : 0;

    return [
      { label: 'Vault entries', value: pokemon.length, icon: Archive, tone: 'text-cyan' },
      { label: 'Species types', value: typeOptions.length, icon: Layers3, tone: 'text-violet' },
      { label: 'Average level', value: averageLevel, icon: Sparkles, tone: 'text-leaf' },
      { label: 'High-tier allies', value: rareCount, icon: Crown, tone: 'text-gold' },
    ];
  }, [pokemon, typeOptions.length]);

  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const resetFilters = () => {
    setFilters(FILTER_DEFAULTS);
    sound('click');
  };

  if (loading) {
    return <CollectionSkeleton />;
  }

  if (error) {
    return (
      <PageTransition className="page-shell">
        <PageHeader
          eyebrow="Trainer archive"
          title="Pokédex Vault"
          description="Your bonded companions are stored in one secure trainer archive."
        />
        <ErrorState
          title="Vault link interrupted"
          message={error}
          onRetry={loadCollection}
        />
      </PageTransition>
    );
  }

  return (
    <PageTransition className="page-shell">
      <PageHeader
        eyebrow="Trainer archive"
        title="Pokédex Vault"
        description="Search, inspect, and organize every companion you have bonded with on your journey."
        actions={
          <Link to="/explore" className="game-button">
            <Search size={16} aria-hidden="true" />
            Find Pokémon
          </Link>
        }
      >
        <div className="mt-5 flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-leaf/20 bg-leaf/8 px-3 py-1.5 font-ui text-[11px] font-bold uppercase tracking-wider text-leaf">
            <span className="status-dot !h-1.5 !w-1.5" />
            Vault synchronized
          </span>
          <span className="rounded-full border border-white/8 bg-white/4 px-3 py-1.5 font-ui text-[11px] uppercase tracking-wider text-text-muted">
            {pokemon.length} bonded companion{pokemon.length === 1 ? '' : 's'}
          </span>
        </div>
      </PageHeader>

      {pokemon.length > 0 && (
        <>
          <section
            aria-label="Collection overview"
            className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4"
          >
            {metrics.map(({ label, value, icon: Icon, tone }, index) => (
              <motion.div
                key={label}
                initial={effectsEnabled ? { opacity: 0, y: 10 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="glass-card rounded-2xl px-4 py-3.5 sm:px-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="hud-label">{label}</p>
                    <p className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
                      {value}
                    </p>
                  </div>
                  <span
                    className={`grid h-10 w-10 place-items-center rounded-xl border border-white/8 bg-white/5 ${tone}`}
                  >
                    <Icon size={18} aria-hidden="true" />
                  </span>
                </div>
              </motion.div>
            ))}
          </section>

          <section
            aria-label="Pokédex controls"
            className="glass-panel mb-6 rounded-3xl p-4 sm:p-5"
          >
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <label className="relative block min-w-0 flex-1">
                <span className="sr-only">Search collection</span>
                <Search
                  size={17}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={filters.search}
                  onChange={(event) => updateFilter('search', event.target.value)}
                  placeholder="Search name, nickname, or Pokédex number"
                  className="game-input !min-h-12 !pl-11 !pr-11"
                />
                {filters.search && (
                  <button
                    type="button"
                    onClick={() => updateFilter('search', '')}
                    className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-text-muted transition hover:bg-white/6 hover:text-white"
                    aria-label="Clear search"
                  >
                    <X size={15} />
                  </button>
                )}
              </label>

              <div className="flex gap-2">
                <label className="relative min-w-0 flex-1 lg:w-52 lg:flex-none">
                  <span className="sr-only">Sort collection</span>
                  <ArrowDownAZ
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"
                    aria-hidden="true"
                  />
                  <select
                    value={filters.sort}
                    onChange={(event) => updateFilter('sort', event.target.value)}
                    className="game-select !min-h-12 !pl-10"
                  >
                    <option value="dex">Pokédex order</option>
                    <option value="recent">Newest caught</option>
                    <option value="name-asc">Name A–Z</option>
                    <option value="level-desc">Level high–low</option>
                    <option value="level-asc">Level low–high</option>
                  </select>
                </label>

                <button
                  type="button"
                  onClick={() => setFiltersOpen((open) => !open)}
                  className="game-button game-button-secondary relative !min-h-12 !px-4 lg:hidden"
                  aria-expanded={filtersOpen}
                  aria-controls="collection-filters"
                >
                  <SlidersHorizontal size={16} />
                  Filters
                  {activeFilterCount > 0 && (
                    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-cyan px-1 text-[10px] text-midnight">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div
              id="collection-filters"
              className={`${filtersOpen ? 'grid' : 'hidden'} mt-4 grid-cols-2 gap-3 border-t border-white/7 pt-4 lg:grid lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]`}
            >
              <FilterSelect
                label="Type"
                value={filters.type}
                onChange={(value) => updateFilter('type', value)}
              >
                <option value="all">All types</option>
                {typeOptions.map((type) => (
                  <option key={type} value={type}>
                    {capitalize(type)}
                  </option>
                ))}
              </FilterSelect>

              <FilterSelect
                label="Generation"
                value={filters.generation}
                onChange={(value) => updateFilter('generation', value)}
              >
                <option value="all">All generations</option>
                {generationOptions.map((generation) => (
                  <option key={generation} value={generation}>
                    Generation {generation}
                  </option>
                ))}
              </FilterSelect>

              <FilterSelect
                label="Field tier"
                value={filters.rarity}
                onChange={(value) => updateFilter('rarity', value)}
              >
                <option value="all">All field tiers</option>
                <option value="common">Common</option>
                <option value="uncommon">Uncommon</option>
                <option value="rare">Rare</option>
                <option value="epic">Epic</option>
                <option value="legendary">Legendary</option>
              </FilterSelect>

              <FilterSelect
                label="Level"
                value={filters.level}
                onChange={(value) => updateFilter('level', value)}
              >
                <option value="all">All levels</option>
                <option value="rookie">Rookie · 1–15</option>
                <option value="trained">Trained · 16–35</option>
                <option value="veteran">Veteran · 36–60</option>
                <option value="elite">Elite · 61+</option>
              </FilterSelect>

              <button
                type="button"
                onClick={resetFilters}
                disabled={!activeFilterCount && !filters.search}
                className="game-button game-button-secondary col-span-2 !min-h-11 !px-4 lg:col-span-1 lg:self-end"
              >
                <RotateCcw size={15} />
                Reset
              </button>
            </div>
          </section>

          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">
                <Filter size={13} aria-hidden="true" />
                Archive results
              </p>
              <h2 className="mt-1 font-display text-lg font-bold text-white">
                {filteredPokemon.length} companion
                {filteredPokemon.length === 1 ? '' : 's'} found
              </h2>
            </div>
            <p className="hidden text-right text-xs text-text-muted sm:block" aria-live="polite">
              Showing {visiblePokemon.length} of {filteredPokemon.length}
            </p>
          </div>
        </>
      )}

      {pokemon.length === 0 ? (
        <EmptyState
          icon={Archive}
          title="Your vault awaits its first entry"
          message="Venture into the wilds, survive an encounter, and form your first new bond."
          action={
            <Link to="/explore" className="game-button">
              Begin an expedition
            </Link>
          }
        />
      ) : filteredPokemon.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching vault entries"
          message="No companion matches this combination of search and filters."
          action={
            <button type="button" onClick={resetFilters} className="game-button">
              <RotateCcw size={15} />
              Clear filters
            </button>
          }
        />
      ) : (
        <>
          <div
            className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
            aria-label="Pokémon collection"
          >
            {visiblePokemon.map((entry, index) => (
              <PokemonCard
                key={entry._id}
                pokemon={entry}
                index={index % REVEAL_STEP}
                onFavoriteChange={(pokemonId, favorite) => {
                  setPokemon((current) =>
                    current.map((pokemonEntry) =>
                      String(pokemonEntry._id) === pokemonId
                        ? { ...pokemonEntry, favorite }
                        : pokemonEntry,
                    ),
                  );
                }}
              />
            ))}
          </div>

          <div className="mt-8 flex flex-col items-center">
            <p className="mb-3 text-xs text-text-muted sm:hidden" aria-live="polite">
              Showing {visiblePokemon.length} of {filteredPokemon.length}
            </p>
            {hasMore ? (
              <button
                type="button"
                onClick={() => {
                  setVisibleCount((count) => count + REVEAL_STEP);
                  sound('click');
                }}
                className="game-button game-button-secondary min-w-52"
              >
                <Layers3 size={16} />
                Load {Math.min(REVEAL_STEP, filteredPokemon.length - visiblePokemon.length)} more
              </button>
            ) : (
              <div className="flex items-center gap-2 font-ui text-xs font-bold uppercase tracking-[0.15em] text-text-muted">
                <span className="h-px w-8 bg-gradient-to-r from-transparent to-white/20" />
                End of archive
                <span className="h-px w-8 bg-gradient-to-l from-transparent to-white/20" />
              </div>
            )}
          </div>
        </>
      )}
    </PageTransition>
  );
}

function FilterSelect({ label, value, onChange, children }) {
  return (
    <label className="block">
      <span className="hud-label mb-1.5 block">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="game-select !min-h-11 !py-2"
      >
        {children}
      </select>
    </label>
  );
}

function CollectionSkeleton() {
  return (
    <div className="page-shell" aria-busy="true" aria-label="Loading Pokédex vault">
      <div className="skeleton mb-6 h-48 rounded-3xl" />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="skeleton h-20 rounded-2xl" />
        ))}
      </div>
      <div className="skeleton mb-6 h-32 rounded-3xl" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {Array.from({ length: 10 }).map((_, index) => (
          <div key={index} className="glass-card rounded-2xl p-4">
            <div className="skeleton aspect-square rounded-2xl" />
            <div className="skeleton mt-4 h-4 w-2/3 rounded" />
            <div className="skeleton mt-3 h-3 w-full rounded" />
            <div className="skeleton mt-2 h-3 w-4/5 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
