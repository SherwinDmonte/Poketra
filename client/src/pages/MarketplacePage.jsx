import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDownUp,
  CheckCircle2,
  Coins,
  Filter,
  Gem,
  HandCoins,
  PackageOpen,
  Search,
  ShieldCheck,
  ShoppingCart,
  Store,
  Tag,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import GameModal from '../components/GameModal';
import LoadingScreen from '../components/LoadingScreen';
import PageHeader from '../components/PageHeader';
import PageTransition from '../components/PageTransition';
import PokemonImage from '../components/PokemonImage';
import { EmptyState, ErrorState } from '../components/StatePanel';
import TypeBadge from '../components/TypeBadge';
import { useAuth } from '../context/AuthContext';
import useAccessibleTabs from '../hooks/useAccessibleTabs';
import useUI from '../hooks/useUI';
import {
  buyFromMarket,
  getListings,
  getMyListings,
  listPokemon,
  removeListing,
} from '../services/marketService';
import { getCollection } from '../services/pokemonService';
import { getFieldTier } from '../utils/pokemon';

const TABS = [
  { key: 'browse', label: 'Trade board', icon: Store },
  { key: 'sell', label: 'List companion', icon: Tag },
  { key: 'my', label: 'My listings', icon: PackageOpen },
];
const TAB_KEYS = TABS.map((tab) => tab.key);

const EMPTY_RESOURCE_ERRORS = {
  listings: '',
  myListings: '',
  collection: '',
};

export default function MarketplacePage() {
  const [tab, setTab] = useState('browse');
  const [listings, setListings] = useState([]);
  const [myListings, setMyListings] = useState([]);
  const [collection, setCollection] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resourceErrors, setResourceErrors] = useState(EMPTY_RESOURCE_ERRORS);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sort, setSort] = useState('newest');
  const [sellPokemon, setSellPokemon] = useState(null);
  const [sellPrice, setSellPrice] = useState('');
  const [buyListing, setBuyListing] = useState(null);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [acting, setActing] = useState(false);
  const [successPulse, setSuccessPulse] = useState('');
  const successTimer = useRef(null);
  const { user, updateUser } = useAuth();
  const { notify, sound } = useUI();
  const { getPanelProps, getTabProps } = useAccessibleTabs({
    tabs: TAB_KEYS,
    activeTab: tab,
    idPrefix: 'marketplace-sections',
    onChange: (nextTab) => {
      setTab(nextTab);
      sound('click');
    },
  });

  const load = useCallback(async ({ initial = false } = {}) => {
    if (initial) setLoading(true);

    const results = await Promise.allSettled([
      getListings(),
      getMyListings(),
      getCollection(),
    ]);

    const nextErrors = { ...EMPTY_RESOURCE_ERRORS };

    if (results[0].status === 'fulfilled') {
      setListings(Array.isArray(results[0].value.data) ? results[0].value.data : []);
    } else {
      nextErrors.listings =
        results[0].reason?.response?.data?.message ||
        'Current marketplace listings could not be loaded.';
    }

    if (results[1].status === 'fulfilled') {
      setMyListings(Array.isArray(results[1].value.data) ? results[1].value.data : []);
    } else {
      nextErrors.myListings =
        results[1].reason?.response?.data?.message ||
        'Your active listings could not be loaded.';
    }

    if (results[2].status === 'fulfilled') {
      setCollection(Array.isArray(results[2].value.data) ? results[2].value.data : []);
    } else {
      nextErrors.collection =
        results[2].reason?.response?.data?.message ||
        'Your collection could not be loaded for trading.';
    }

    setResourceErrors(nextErrors);
    setLoading(false);
  }, []);

  useEffect(() => {
    load({ initial: true });
  }, [load]);

  useEffect(
    () => () => {
      if (successTimer.current) window.clearTimeout(successTimer.current);
    },
    [],
  );

  const typeOptions = useMemo(
    () => ['all', ...new Set(listings.flatMap((listing) => listing.pokemonData.types))],
    [listings],
  );

  const visibleListings = useMemo(() => {
    const filtered = listings.filter((listing) => {
      const nameMatch = listing.pokemonData.name.toLowerCase().includes(search.toLowerCase()) ||
        listing.sellerName.toLowerCase().includes(search.toLowerCase());
      const typeMatch = typeFilter === 'all' || listing.pokemonData.types.includes(typeFilter);
      return nameMatch && typeMatch;
    });

    return [...filtered].sort((a, b) => {
      if (sort === 'price-low') return a.price - b.price;
      if (sort === 'price-high') return b.price - a.price;
      if (sort === 'level') return b.pokemonData.level - a.pokemonData.level;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [listings, search, sort, typeFilter]);

  const activePokemonIds = new Set(
    myListings.map((listing) =>
      typeof listing.pokemon === 'object' ? listing.pokemon?._id : String(listing.pokemon),
    ),
  );
  const sellable = collection.filter(
    (pokemon) =>
      !pokemon.isStarter &&
      !pokemon.listedForSale &&
      !pokemon.activeBattle &&
      !activePokemonIds.has(String(pokemon._id)),
  );
  const sellDataError = resourceErrors.collection || resourceErrors.myListings;

  const handleBuy = async () => {
    if (!buyListing) return;
    if (user.coins < buyListing.price) {
      notify({
        type: 'error',
        title: 'Insufficient coins',
        message: `You need ${buyListing.price - user.coins} more coins to complete this trade.`,
      });
      sound('error');
      return;
    }

    setActing(true);
    try {
      const { data } = await buyFromMarket(buyListing._id);
      updateUser({ coins: data.coins });
      setBuyListing(null);
      setSuccessPulse('purchase');
      sound('reward');
      notify({ type: 'success', title: 'Trade complete', message: data.message });
      void load();
      if (successTimer.current) window.clearTimeout(successTimer.current);
      successTimer.current = window.setTimeout(() => {
        setSuccessPulse('');
        successTimer.current = null;
      }, 1800);
    } catch (error) {
      notify({
        type: 'error',
        title: 'Trade failed',
        message: error.response?.data?.message || 'The listing is no longer available.',
      });
      sound('error');
      await load();
    } finally {
      setActing(false);
    }
  };

  const handleList = async () => {
    if (!sellPokemon) return;
    const price = Number(sellPrice);
    if (!Number.isInteger(price) || price < 10 || price > 99999) {
      notify({
        type: 'warning',
        title: 'Invalid listing price',
        message: 'Choose a whole number between 10 and 99,999 coins.',
      });
      return;
    }

    setActing(true);
    try {
      await listPokemon(sellPokemon._id, price);
      notify({
        type: 'success',
        title: 'Listing transmitted',
        message: `${sellPokemon.name} is now available for ${price.toLocaleString()} coins.`,
      });
      sound('success');
      setSellPokemon(null);
      setSellPrice('');
      setTab('my');
      await load();
    } catch (error) {
      notify({
        type: 'error',
        title: 'Listing failed',
        message: error.response?.data?.message || 'Could not create the listing.',
      });
      sound('error');
      await load();
    } finally {
      setActing(false);
    }
  };

  const handleRemove = async () => {
    if (!removeTarget) return;
    setActing(true);
    try {
      await removeListing(removeTarget._id);
      notify({
        type: 'success',
        title: 'Listing recalled',
        message: `${removeTarget.pokemonData.name} has been removed from the board.`,
      });
      setRemoveTarget(null);
      await load();
    } catch (error) {
      notify({
        type: 'error',
        title: 'Recall failed',
        message: error.response?.data?.message || 'Could not remove this listing.',
      });
      await load();
    } finally {
      setActing(false);
    }
  };

  if (loading) return <LoadingScreen label="Connecting to the trade network" />;

  return (
    <PageTransition className="page-shell">
      <PageHeader
        eyebrow="Inter-trainer commerce"
        title="Aether Market"
        description="A secure exchange for bonded companions. Compare combat telemetry, review sellers, and authorize direct transfers."
        actions={
          <div className="flex items-center gap-3 rounded-2xl border border-gold/20 bg-gold/[0.07] px-4 py-3">
            <Coins size={20} className="text-gold" />
            <div>
              <p className="hud-label">Buying power</p>
              <p className="font-display text-xl font-bold text-gold">{user.coins.toLocaleString()}</p>
            </div>
          </div>
        }
      >
        <div className="mt-5 flex flex-wrap gap-4 text-xs text-text-muted">
          <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-leaf" /> Verified ownership</span>
          <span className="flex items-center gap-1.5"><TrendingUp size={14} className="text-cyan" /> Current listings</span>
          <span className="flex items-center gap-1.5"><HandCoins size={14} className="text-gold" /> Direct settlement</span>
        </div>
      </PageHeader>

      <div
        className="mb-6 grid grid-cols-3 gap-1 rounded-2xl border border-white/7 bg-black/20 p-1.5"
        role="tablist"
        aria-label="Marketplace sections"
      >
            {TABS.map(({ key, label, icon: Icon }, index) => (
              <button
                key={key}
                type="button"
                {...getTabProps(key, index)}
                className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-2 font-ui text-[10px] font-bold uppercase tracking-wider transition sm:text-xs ${
                  tab === key
                    ? 'border border-cyan/20 bg-gradient-to-r from-ocean/15 to-violet/10 text-cyan shadow-lg'
                    : 'text-text-muted hover:bg-white/[0.035] hover:text-white'
                }`}
              >
                <Icon size={15} />
                <span className="hidden sm:inline">{label}</span>
                <span className="sm:hidden">{key}</span>
                {key === 'my' && myListings.length > 0 && (
                  <span className="rounded-full bg-cyan/15 px-1.5 text-[9px]">{myListings.length}</span>
                )}
              </button>
            ))}
      </div>

      {TAB_KEYS.filter((panelTab) => panelTab !== tab).map((panelTab) => (
        <div key={panelTab} hidden {...getPanelProps(panelTab)} />
      ))}

      {tab === 'browse' && (
        <div {...getPanelProps('browse')}>
          {resourceErrors.listings ? (
            <ErrorState
              title="Trade board unavailable"
              message={resourceErrors.listings}
              onRetry={load}
            />
          ) : (
            <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="glass-card mb-5 grid gap-3 rounded-2xl p-3 md:grid-cols-[1fr_auto_auto]">
                <label className="relative">
                  <span className="sr-only">Search listings</span>
                  <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="game-input !min-h-11 !pl-10"
                    placeholder="Search companion or seller…"
                  />
                </label>
                <label className="relative min-w-40">
                  <span className="sr-only">Filter by type</span>
                  <Filter size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                  <select
                    value={typeFilter}
                    onChange={(event) => setTypeFilter(event.target.value)}
                    className="game-select !min-h-11 !pl-10 capitalize"
                  >
                    {typeOptions.map((type) => (
                      <option key={type} value={type}>{type === 'all' ? 'All types' : type}</option>
                    ))}
                  </select>
                </label>
                <label className="relative min-w-44">
                  <span className="sr-only">Sort listings</span>
                  <ArrowDownUp size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted" />
                  <select
                    value={sort}
                    onChange={(event) => setSort(event.target.value)}
                    className="game-select !min-h-11 !pl-10"
                  >
                    <option value="newest">Newest signal</option>
                    <option value="price-low">Lowest price</option>
                    <option value="price-high">Highest price</option>
                    <option value="level">Highest level</option>
                  </select>
                </label>
              </div>

              {visibleListings.length === 0 ? (
                <EmptyState
                  icon={Store}
                  title="No signals match"
                  message={listings.length ? 'Adjust your search or filters to scan the full market.' : 'No trainers have active listings yet.'}
                  action={
                    listings.length ? (
                      <button
                        type="button"
                        className="game-button game-button-secondary"
                        onClick={() => {
                          setSearch('');
                          setTypeFilter('all');
                        }}
                      >
                        Clear filters
                      </button>
                    ) : undefined
                  }
                />
              ) : (
                <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                  {visibleListings.map((listing, index) => (
                    <MarketCard
                      key={listing._id}
                      listing={listing}
                      index={index}
                      mine={String(listing.seller) === String(user._id)}
                      canAfford={user.coins >= listing.price}
                      onBuy={() => setBuyListing(listing)}
                    />
                  ))}
                </div>
              )}
            </motion.section>
          )}
        </div>
      )}

      {tab === 'sell' && (
        <div {...getPanelProps('sell')}>
          {sellDataError ? (
            <ErrorState
              title="Listing roster unavailable"
              message={sellDataError}
              onRetry={load}
            />
          ) : (
            <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <div className="glass-card mb-5 rounded-2xl border-gold/10 p-5">
                <div className="flex items-start gap-4">
                  <div className="rounded-xl bg-gold/10 p-3 text-gold"><Gem size={22} /></div>
                  <div>
                    <h2 className="font-display font-bold">Choose a companion to list</h2>
                    <p className="mt-1 text-sm text-text-muted">
                      Bonded starters, active battlers, and current listings are excluded from this roster.
                    </p>
                  </div>
                </div>
              </div>
              {sellable.length === 0 ? (
                <EmptyState
                  icon={PackageOpen}
                  title="No eligible companions"
                  message="Catch another companion, finish its battle, or recall an active listing."
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {sellable.map((pokemon, index) => (
                    <motion.button
                      key={pokemon._id}
                      type="button"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.035 }}
                      onClick={() => {
                        setSellPokemon(pokemon);
                        setSellPrice('');
                      }}
                      className="glass-card glass-card-hover flex items-center gap-4 rounded-2xl p-4 text-left"
                    >
                      <div className="grid h-20 w-20 place-items-center rounded-2xl bg-gradient-to-br from-ocean/10 to-violet/10">
                        <PokemonImage src={pokemon.sprite} alt="" className="h-18 w-18 object-contain" loading="lazy" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <p className="truncate font-display text-sm font-bold capitalize">{pokemon.name}</p>
                          <span className="text-xs font-bold text-cyan">LV {pokemon.level}</span>
                        </div>
                        <div className="mt-2 flex gap-1">
                          {pokemon.types.map((type) => <TypeBadge key={type} type={type} compact />)}
                        </div>
                        <p className="mt-2 font-ui text-[9px] font-bold uppercase tracking-wider text-gold">
                          Open listing console
                        </p>
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.section>
          )}
        </div>
      )}

      {tab === 'my' && (
        <div {...getPanelProps('my')}>
          {resourceErrors.myListings ? (
            <ErrorState
              title="Your listings are unavailable"
              message={resourceErrors.myListings}
              onRetry={load}
            />
          ) : (
            <motion.section initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              {myListings.length === 0 ? (
                <EmptyState
                  icon={Tag}
                  title="No active listings"
                  message="Companions you offer to the network will appear here."
                  action={
                    <button type="button" className="game-button" onClick={() => setTab('sell')}>
                      Create a listing
                    </button>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {myListings.map((listing, index) => (
                    <motion.div
                      key={listing._id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.04 }}
                      className="glass-card flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex flex-1 items-center gap-4">
                        <div className="grid h-16 w-16 place-items-center rounded-2xl bg-ocean/[0.055]">
                          <PokemonImage src={listing.pokemonData.sprite} alt="" className="h-14 w-14 object-contain" />
                        </div>
                        <div>
                          <p className="font-display font-bold capitalize">{listing.pokemonData.name}</p>
                          <p className="text-xs text-text-muted">
                            Level {listing.pokemonData.level} · Listed {new Date(listing.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-4 sm:justify-end">
                        <div className="text-left sm:text-right">
                          <p className="font-display text-lg font-bold text-gold">{listing.price.toLocaleString()}</p>
                          <p className="hud-label">Asking price</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setRemoveTarget(listing)}
                          className="game-button game-button-secondary !border-ember/20 !text-ember"
                        >
                          <Trash2 size={15} />
                          Recall
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.section>
          )}
        </div>
      )}

      <GameModal
        open={Boolean(buyListing)}
        onClose={() => !acting && setBuyListing(null)}
        title="Authorize companion transfer"
        description="Ownership and coins will move immediately when confirmed."
        footer={
          <div className="flex gap-3">
            <button type="button" onClick={() => setBuyListing(null)} className="game-button game-button-secondary flex-1" disabled={acting}>
              Cancel
            </button>
            <button type="button" onClick={handleBuy} className="game-button flex-1" disabled={acting || !buyListing || user.coins < buyListing.price}>
              {acting ? 'Authorizing…' : 'Complete trade'}
            </button>
          </div>
        }
      >
        {buyListing && (
          <div>
            <div className="flex items-center gap-4 rounded-2xl border border-white/7 bg-white/[0.025] p-4">
              <PokemonImage src={buyListing.pokemonData.sprite} alt="" className="h-24 w-24 object-contain" />
              <div className="flex-1">
                <h3 className="font-display text-lg font-bold capitalize">{buyListing.pokemonData.name}</h3>
                <p className="text-sm text-text-muted">Level {buyListing.pokemonData.level} · Seller {buyListing.sellerName}</p>
                <div className="mt-2 flex gap-1">
                  {buyListing.pokemonData.types.map((type) => <TypeBadge key={type} type={type} compact />)}
                </div>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-black/20 p-3">
                <p className="hud-label">Trade price</p>
                <p className="mt-1 font-display text-xl font-bold text-gold">{buyListing.price.toLocaleString()}</p>
              </div>
              <div className="rounded-xl bg-black/20 p-3">
                <p className="hud-label">Balance after</p>
                <p className={`mt-1 font-display text-xl font-bold ${user.coins >= buyListing.price ? 'text-leaf' : 'text-ember'}`}>
                  {(user.coins - buyListing.price).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        )}
      </GameModal>

      <GameModal
        open={Boolean(sellPokemon)}
        onClose={() => !acting && setSellPokemon(null)}
        title="Create market listing"
        description="Set a fair price between 10 and 99,999 coins."
        footer={
          <div className="flex gap-3">
            <button type="button" onClick={() => setSellPokemon(null)} className="game-button game-button-secondary flex-1" disabled={acting}>
              Cancel
            </button>
            <button type="button" onClick={handleList} className="game-button flex-1" disabled={acting || !sellPrice}>
              {acting ? 'Transmitting…' : 'Publish listing'}
            </button>
          </div>
        }
      >
        {sellPokemon && (
          <>
            <div className="flex items-center gap-4 rounded-2xl border border-white/7 bg-white/[0.025] p-4">
              <PokemonImage src={sellPokemon.sprite} alt="" className="h-20 w-20 object-contain" />
              <div>
                <p className="font-display font-bold capitalize">{sellPokemon.name}</p>
                <p className="text-sm text-text-muted">Level {sellPokemon.level}</p>
              </div>
            </div>
            <label className="mt-5 block">
              <span className="hud-label mb-2 block">Asking price</span>
              <div className="relative">
                <Coins size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gold" />
                <input
                  type="number"
                  min="10"
                  max="99999"
                  step="1"
                  value={sellPrice}
                  onChange={(event) => setSellPrice(event.target.value)}
                  className="game-input !pl-10"
                  placeholder="Enter coin amount"
                  autoFocus
                />
              </div>
            </label>
          </>
        )}
      </GameModal>

      <GameModal
        open={Boolean(removeTarget)}
        onClose={() => !acting && setRemoveTarget(null)}
        title="Recall listing?"
        description="The companion will remain in your collection."
        footer={
          <div className="flex gap-3">
            <button type="button" className="game-button game-button-secondary flex-1" onClick={() => setRemoveTarget(null)} disabled={acting}>Keep listing</button>
            <button type="button" className="game-button game-button-danger flex-1" onClick={handleRemove} disabled={acting}>
              {acting ? 'Recalling…' : 'Recall now'}
            </button>
          </div>
        }
      >
        <p className="text-sm text-text-muted">
          This action only removes the market signal. It does not release or modify the companion.
        </p>
      </GameModal>

      <AnimatePresence>
        {successPulse && (
          <motion.div
            className="pointer-events-none fixed inset-0 z-[120] grid place-items-center bg-black/30 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.15, opacity: 0 }}
              className="glass-panel rounded-3xl border-leaf/30 px-10 py-8 text-center shadow-[0_0_80px_rgba(45,226,166,.18)]"
            >
              <CheckCircle2 size={52} className="mx-auto text-leaf" />
              <p className="mt-4 font-display text-xl font-bold">Ownership synchronized</p>
              <p className="mt-1 text-sm text-text-muted">Your new companion is in the Pokédex Vault.</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}

function MarketCard({ listing, index, mine, canAfford, onBuy }) {
  const fieldTier = getFieldTier(listing.pokemonData);

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.035, 0.28) }}
      className={`pokemon-card-premium rarity-${fieldTier} group relative overflow-hidden rounded-3xl border p-4`}
    >
      <div className="relative flex min-h-44 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-b from-white/[0.055] to-transparent">
        <div className="absolute h-32 w-32 rounded-full bg-[rgba(var(--rarity),.12)] blur-3xl" />
        <PokemonImage
          src={listing.pokemonData.sprite}
          alt={listing.pokemonData.name}
          className="relative z-10 h-40 w-40 object-contain drop-shadow-[0_20px_18px_rgba(0,0,0,.45)] transition duration-500 group-hover:-translate-y-2 group-hover:scale-110"
          loading="lazy"
        />
        <span className="absolute left-3 top-3 rounded-full border border-white/9 bg-black/30 px-2.5 py-1 font-ui text-[9px] font-bold uppercase tracking-wider text-white/70 backdrop-blur">
          {fieldTier} tier
        </span>
        <span className="absolute right-3 top-3 rounded-lg border border-cyan/15 bg-cyan/10 px-2 py-1 font-display text-[10px] font-bold text-cyan">
          LV {listing.pokemonData.level}
        </span>
      </div>
      <div className="px-1 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold capitalize">{listing.pokemonData.name}</h2>
            <p className="mt-0.5 text-xs text-text-muted">Seller · {listing.sellerName}</p>
          </div>
          <div className="text-right">
            <p className="font-display text-lg font-bold text-gold">{listing.price.toLocaleString()}</p>
            <p className="hud-label">Coins</p>
          </div>
        </div>
        <div className="mt-2 flex gap-1">
          {listing.pokemonData.types.map((type) => <TypeBadge key={type} type={type} compact />)}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 border-y border-white/6 py-3 text-center">
          <div><p className="font-display text-sm font-bold text-ember">{listing.pokemonData.attack}</p><p className="hud-label">ATK</p></div>
          <div><p className="font-display text-sm font-bold text-ocean">{listing.pokemonData.defense}</p><p className="hud-label">DEF</p></div>
          <div><p className="font-display text-sm font-bold text-gold">{listing.pokemonData.speed}</p><p className="hud-label">SPD</p></div>
        </div>
        {mine ? (
          <div className="mt-4 flex min-h-11 items-center justify-center rounded-xl border border-cyan/15 bg-cyan/[0.055] font-ui text-xs font-bold uppercase tracking-wide text-cyan">
            Your listing
          </div>
        ) : (
          <button
            type="button"
            onClick={onBuy}
            className={`game-button mt-4 w-full ${!canAfford ? 'game-button-secondary !text-ember' : ''}`}
          >
            <ShoppingCart size={15} />
            {canAfford ? 'Review trade' : 'Insufficient coins'}
          </button>
        )}
      </div>
    </motion.article>
  );
}
