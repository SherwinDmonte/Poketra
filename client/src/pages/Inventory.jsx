import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Backpack,
  Candy,
  Check,
  CircleAlert,
  CircleCheck,
  CircleDot,
  HeartPulse,
  LoaderCircle,
  LockKeyhole,
  PackageOpen,
  Pill,
  Search,
  ShieldPlus,
  Sparkles,
  Syringe,
  WandSparkles,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import GameModal from '../components/GameModal';
import LoadingScreen from '../components/LoadingScreen';
import PageHeader from '../components/PageHeader';
import PageTransition from '../components/PageTransition';
import PokemonImage from '../components/PokemonImage';
import { EmptyState, ErrorState } from '../components/StatePanel';
import useAccessibleTabs from '../hooks/useAccessibleTabs';
import useUI from '../hooks/useUI';
import { getDisplayName } from '../utils/pokemon';
import { getCollection } from '../services/pokemonService';
import {
  getInventory,
  usePotion as consumePotion,
  useRareCandy as consumeRareCandy,
} from '../services/shopService';

const ITEM_INFO = {
  pokeball: {
    name: 'Poké Ball',
    category: 'capture',
    icon: CircleDot,
    description: 'A reliable capsule for catching wild Pokémon.',
    effect: 'Standard catch rate',
    accent: 'text-ember',
    surface: 'from-ember/18 to-orange-500/5',
  },
  greatball: {
    name: 'Great Ball',
    category: 'capture',
    icon: ShieldPlus,
    description: 'Reinforced capture gear for tougher encounters.',
    effect: '+20 catch bonus',
    accent: 'text-ocean',
    surface: 'from-ocean/18 to-blue-500/5',
  },
  ultraball: {
    name: 'Ultra Ball',
    category: 'capture',
    icon: Sparkles,
    description: 'Elite capture technology for rare discoveries.',
    effect: '+40 catch bonus',
    accent: 'text-gold',
    surface: 'from-gold/18 to-orange-400/5',
  },
  potion: {
    name: 'Potion',
    category: 'healing',
    icon: Pill,
    description: 'A field tonic that restores an ally’s vitality.',
    effect: 'Restores 30 HP',
    accent: 'text-leaf',
    surface: 'from-leaf/18 to-emerald-500/5',
  },
  superpotion: {
    name: 'Super Potion',
    category: 'healing',
    icon: Syringe,
    description: 'A concentrated tonic for serious battle damage.',
    effect: 'Restores 60 HP',
    accent: 'text-cyan',
    surface: 'from-cyan/18 to-blue-500/5',
  },
  rarecandy: {
    name: 'Rare Candy',
    category: 'evolution',
    icon: Candy,
    description: 'A crystallized catalyst brimming with growth energy.',
    effect: '+1 level instantly',
    accent: 'text-violet',
    surface: 'from-violet/22 to-fuchsia-500/5',
  },
};

const CATEGORIES = [
  { key: 'all', label: 'All items', icon: PackageOpen },
  { key: 'capture', label: 'Capture', icon: CircleDot },
  { key: 'healing', label: 'Healing', icon: HeartPulse },
  { key: 'evolution', label: 'Evolution', icon: WandSparkles },
];

const USABLE_ITEMS = new Set(['potion', 'superpotion', 'rarecandy']);
const CATEGORY_KEYS = CATEGORIES.map((category) => category.key);

export default function InventoryPage() {
  const [inventory, setInventory] = useState(null);
  const [pokemon, setPokemon] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('all');
  const [using, setUsing] = useState(null);
  const [actionPending, setActionPending] = useState(false);
  const [actionTarget, setActionTarget] = useState('');
  const [feedback, setFeedback] = useState(null);
  const { effectsEnabled, notify, sound } = useUI();
  const { getPanelProps, getTabProps } = useAccessibleTabs({
    tabs: CATEGORY_KEYS,
    activeTab: category,
    idPrefix: 'inventory-categories',
    onChange: (nextCategory) => {
      setCategory(nextCategory);
      sound('click');
    },
  });

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [inventoryResponse, collectionResponse] = await Promise.all([
        getInventory(),
        getCollection(),
      ]);
      setInventory(inventoryResponse.data);
      setPokemon(Array.isArray(collectionResponse.data) ? collectionResponse.data : []);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          'Your adventurer’s bag could not be opened. Check your connection and try again.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const items = useMemo(
    () =>
      Object.entries(ITEM_INFO).map(([key, info]) => ({
        key,
        ...info,
        count: inventory?.[key] || 0,
      })),
    [inventory],
  );

  const visibleItems = useMemo(
    () => items.filter((item) => category === 'all' || item.category === category),
    [category, items],
  );

  const totalItems = items.reduce((total, item) => total + item.count, 0);
  const stockedTypes = items.filter((item) => item.count > 0).length;
  const usableTotal = items
    .filter((item) => USABLE_ITEMS.has(item.key))
    .reduce((total, item) => total + item.count, 0);

  const openUseModal = (itemKey) => {
    if (actionPending || !inventory?.[itemKey]) return;
    setUsing({ itemKey });
    setFeedback(null);
    sound('click');
  };

  const closeUseModal = () => {
    if (!actionPending) setUsing(null);
  };

  const handleSelectPokemon = async (selectedPokemon) => {
    if (!using || actionPending || !canUseItem(using.itemKey, selectedPokemon)) return;

    const { itemKey } = using;
    const previousName = getDisplayName(selectedPokemon);
    setActionPending(true);
    setActionTarget(selectedPokemon._id);
    setFeedback(null);

    try {
      let response;
      let message;

      if (itemKey === 'rarecandy') {
        response = await consumeRareCandy(selectedPokemon._id);
        message = `${capitalize(previousName)} reached Lv. ${response.data.pokemon.level}.`;
        if (response.data.evolution) {
          message += ` Evolution complete: ${capitalize(response.data.evolution.from)} became ${capitalize(response.data.evolution.to)}!`;
        }
      } else {
        response = await consumePotion(selectedPokemon._id, itemKey);
        message = `${capitalize(previousName)} recovered ${response.data.healed} HP.`;
      }

      setInventory(response.data.inventory);
      setPokemon((current) =>
        current.map((entry) =>
          entry._id === response.data.pokemon._id
            ? { ...entry, ...response.data.pokemon }
            : entry,
        ),
      );
      setFeedback({ type: 'success', message });
      notify({
        type: 'success',
        title: itemKey === 'rarecandy' ? 'Growth catalyst activated' : 'Healing complete',
        message,
      });
      setUsing(null);
    } catch (requestError) {
      const message = requestError.response?.data?.message || 'The item could not be used.';
      setFeedback({ type: 'error', message });
      notify({
        type: 'error',
        title: 'Item use failed',
        message,
      });
    } finally {
      setActionPending(false);
      setActionTarget('');
    }
  };

  if (loading) {
    return <LoadingScreen label="Opening adventurer’s bag" />;
  }

  if (error || !inventory) {
    return (
      <PageTransition className="page-shell">
        <PageHeader
          eyebrow="Field equipment"
          title="Adventurer’s Bag"
          description="Capture gear, restoration supplies, and rare growth catalysts."
        />
        <ErrorState title="Bag seal disrupted" message={error} onRetry={loadInventory} />
      </PageTransition>
    );
  }

  const activeItem = using ? ITEM_INFO[using.itemKey] : null;

  return (
    <PageTransition className="page-shell">
      <PageHeader
        eyebrow="Field equipment"
        title="Adventurer’s Bag"
        description="Manage capture gear, restore your companions, and prepare every expedition from one enchanted pack."
        actions={
          <Link to="/shop" className="game-button">
            <Sparkles size={16} aria-hidden="true" />
            Visit item shop
          </Link>
        }
      >
        <div className="mt-5 grid max-w-2xl grid-cols-3 gap-2 sm:gap-3">
          <BagMetric label="Items packed" value={totalItems} />
          <BagMetric label="Stocked types" value={`${stockedTypes}/${items.length}`} />
          <BagMetric label="Ready to use" value={usableTotal} />
        </div>
      </PageHeader>

      <AnimatePresence mode="wait">
        {feedback && (
          <motion.div
            key={`${feedback.type}-${feedback.message}`}
            role={feedback.type === 'error' ? 'alert' : 'status'}
            initial={effectsEnabled ? { opacity: 0, y: -10 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`mb-5 flex items-start gap-3 rounded-2xl border px-4 py-3.5 ${
              feedback.type === 'success'
                ? 'border-leaf/25 bg-leaf/10 text-leaf-light'
                : 'border-ember/25 bg-ember/10 text-ember-light'
            }`}
          >
            {feedback.type === 'success' ? (
              <CircleCheck size={19} className="mt-0.5 shrink-0" aria-hidden="true" />
            ) : (
              <CircleAlert size={19} className="mt-0.5 shrink-0" aria-hidden="true" />
            )}
            <p className="flex-1 text-sm font-medium leading-6">{feedback.message}</p>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="grid h-7 w-7 shrink-0 place-items-center rounded-lg transition hover:bg-white/8"
              aria-label="Dismiss message"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <section className="glass-panel overflow-hidden rounded-3xl" aria-labelledby="bag-contents-title">
        <div className="border-b border-white/7 px-4 pt-4 sm:px-6 sm:pt-5">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <motion.span
                initial={effectsEnabled ? { rotate: -8, scale: 0.85 } : false}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                className="grid h-11 w-11 place-items-center rounded-2xl border border-violet/20 bg-violet/10 text-violet"
              >
                <Backpack size={21} aria-hidden="true" />
              </motion.span>
              <div>
                <p className="hud-label">Organized storage</p>
                <h2 id="bag-contents-title" className="section-title mt-0.5 text-white">
                  Bag contents
                </h2>
              </div>
            </div>
            <p className="hidden text-xs text-text-muted sm:block">
              {visibleItems.length} item type{visibleItems.length === 1 ? '' : 's'}
            </p>
          </div>

          <div
            className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-4"
            role="tablist"
            aria-label="Inventory categories"
          >
            {CATEGORIES.map((entry, index) => {
              const Icon = entry.icon;
              const selected = category === entry.key;
              const categoryCount =
                entry.key === 'all'
                  ? totalItems
                  : items
                      .filter((item) => item.category === entry.key)
                      .reduce((total, item) => total + item.count, 0);

              return (
                <motion.button
                  key={entry.key}
                  type="button"
                  {...getTabProps(entry.key, index)}
                  whileTap={effectsEnabled ? { scale: 0.97 } : undefined}
                  className={`relative inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 font-ui text-xs font-bold uppercase tracking-wider transition ${
                    selected
                      ? 'border-cyan/35 bg-cyan/12 text-cyan shadow-[0_0_20px_rgba(35,230,255,.08)]'
                      : 'border-transparent text-text-muted hover:border-white/8 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon size={14} aria-hidden="true" />
                  {entry.label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] ${
                      selected ? 'bg-cyan/15 text-cyan' : 'bg-white/6 text-text-muted'
                    }`}
                  >
                    {categoryCount}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {CATEGORY_KEYS.map((panelCategory) => (
          <div
            key={panelCategory}
            className="p-4 sm:p-6"
            hidden={panelCategory !== category}
            {...getPanelProps(panelCategory)}
          >
            {panelCategory === category &&
              (visibleItems.length ? (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {visibleItems.map((item, index) => (
                    <InventoryCard
                      key={item.key}
                      item={item}
                      index={index}
                      effectsEnabled={effectsEnabled}
                      actionPending={actionPending}
                      onUse={() => openUseModal(item.key)}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Search}
                  title="No supplies in this compartment"
                  message="Choose another bag category to inspect your remaining equipment."
                />
              ))}
          </div>
        ))}
      </section>

      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-white/7 bg-white/[0.025] px-4 py-3.5 text-xs leading-5 text-text-muted">
        <LockKeyhole size={16} className="mt-0.5 shrink-0 text-cyan" aria-hidden="true" />
        <p>
          Item consumption is locked while an action is resolving, preventing accidental
          duplicate use. Capture capsules are deployed from wild encounters.
        </p>
      </div>

      <GameModal
        open={Boolean(using)}
        onClose={closeUseModal}
        title={activeItem ? `Use ${activeItem.name}` : 'Use item'}
        description={
          activeItem
            ? `${activeItem.effect}. Choose an eligible companion.`
            : 'Choose a companion.'
        }
        width="max-w-xl"
        footer={
          <button
            type="button"
            onClick={closeUseModal}
            disabled={actionPending}
            className="game-button game-button-secondary w-full"
          >
            {actionPending ? (
              <>
                <LoaderCircle size={16} className="animate-spin" />
                Resolving action
              </>
            ) : (
              'Cancel'
            )}
          </button>
        }
      >
        <div aria-busy={actionPending}>
          {feedback?.type === 'error' && (
            <div
              role="alert"
              className="mb-3 flex items-start gap-2 rounded-xl border border-ember/25 bg-ember/10 px-3.5 py-3 text-sm text-ember-light"
            >
              <CircleAlert size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{feedback.message}</span>
            </div>
          )}
          {pokemon.length ? (
            <ul className="space-y-2.5" aria-label="Eligible Pokémon">
              {pokemon.map((entry) => {
                const eligible = canUseItem(using?.itemKey, entry);
                const hpPercent = getPercent(entry.hp, entry.maxHp);
                const displayName = getDisplayName(entry);

                return (
                  <li key={entry._id}>
                    <button
                      type="button"
                      onClick={() => handleSelectPokemon(entry)}
                      disabled={!eligible || actionPending}
                      className={`group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border p-3 text-left transition sm:p-4 ${
                        eligible
                          ? 'border-white/10 bg-white/[0.035] hover:border-cyan/35 hover:bg-cyan/[0.055]'
                          : 'cursor-not-allowed border-white/5 bg-black/15 opacity-45'
                      }`}
                    >
                      <div className="relative grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-white/7 bg-black/20">
                        <div className="absolute inset-3 rounded-full bg-violet/10 blur-lg" />
                        <PokemonImage
                          src={entry.sprite}
                          alt=""
                          className="relative h-14 w-14 object-contain drop-shadow-md"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-3">
                          <p className="truncate font-display text-sm font-bold capitalize text-white">
                            {displayName}
                          </p>
                          <span className="shrink-0 font-ui text-[10px] font-bold uppercase tracking-wider text-text-muted">
                            Lv. {entry.level}
                          </span>
                        </div>
                        <div className="mt-2">
                          <div className="mb-1 flex justify-between text-[10px] text-text-muted">
                            <span>Vitality</span>
                            <span>
                              {entry.hp}/{entry.maxHp}
                            </span>
                          </div>
                          <div className="progress-track !h-1.5">
                            <div
                              className={`h-full rounded-full ${
                                hpPercent > 50
                                  ? 'bg-leaf'
                                  : hpPercent > 20
                                    ? 'bg-gold'
                                    : 'bg-ember'
                              }`}
                              style={{ width: `${hpPercent}%` }}
                            />
                          </div>
                        </div>
                        <p
                          className={`mt-2 text-[10px] font-semibold ${
                            eligible ? 'text-cyan' : 'text-text-muted'
                          }`}
                        >
                          {eligibilityMessage(using?.itemKey, entry)}
                        </p>
                      </div>
                      <span
                        className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl border ${
                          eligible
                            ? 'border-cyan/20 bg-cyan/10 text-cyan'
                            : 'border-white/7 bg-white/[0.025] text-text-muted'
                        }`}
                      >
                        {actionPending && actionTarget === entry._id ? (
                          <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
                        ) : eligible ? (
                          <Check size={15} aria-hidden="true" />
                        ) : (
                          <LockKeyhole size={13} aria-hidden="true" />
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon={Backpack}
              title="No companion available"
              message="Catch a Pokémon before using healing or growth supplies."
              action={
                <Link to="/explore" onClick={closeUseModal} className="game-button">
                  Begin an expedition
                </Link>
              }
            />
          )}
        </div>
      </GameModal>
    </PageTransition>
  );
}

function BagMetric({ label, value }) {
  return (
    <div className="rounded-2xl border border-white/8 bg-black/20 px-3 py-3 backdrop-blur-sm sm:px-4">
      <p className="hud-label truncate">{label}</p>
      <motion.p
        key={value}
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-1 font-display text-lg font-bold text-white sm:text-xl"
      >
        {value}
      </motion.p>
    </div>
  );
}

function InventoryCard({ item, index, effectsEnabled, actionPending, onUse }) {
  const Icon = item.icon;
  const usable = USABLE_ITEMS.has(item.key);
  const inStock = item.count > 0;

  return (
    <motion.article
      initial={effectsEnabled ? { opacity: 0, y: 14 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      whileHover={effectsEnabled && inStock ? { y: -4 } : undefined}
      className={`relative isolate overflow-hidden rounded-2xl border p-5 ${
        inStock
          ? 'border-white/10 bg-gradient-to-br from-[#151f31] to-[#0a101c] shadow-[0_18px_45px_rgba(0,0,0,.24)]'
          : 'border-white/6 bg-black/20 opacity-55'
      }`}
    >
      <div className={`absolute inset-0 -z-10 bg-gradient-to-br ${item.surface}`} />
      <div className="absolute -right-10 -top-10 -z-10 h-32 w-32 rounded-full border-[24px] border-white/[0.018]" />

      <div className="flex items-start justify-between gap-4">
        <span
          className={`grid h-14 w-14 place-items-center rounded-2xl border border-white/10 bg-black/25 ${item.accent}`}
        >
          <Icon size={26} strokeWidth={1.7} aria-hidden="true" />
        </span>
        <div className="text-right">
          <p className="hud-label">Quantity</p>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={item.count}
              initial={effectsEnabled ? { opacity: 0, scale: 0.65, y: -5 } : false}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.65, y: 5 }}
              className="font-display text-3xl font-bold text-white"
            >
              {item.count}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>

      <p className={`mt-5 font-ui text-[10px] font-bold uppercase tracking-[0.16em] ${item.accent}`}>
        {item.effect}
      </p>
      <h3 className="mt-1 font-display text-lg font-bold text-white">{item.name}</h3>
      <p className="mt-2 min-h-10 text-xs leading-5 text-text-muted">{item.description}</p>

      <div className="mt-5 border-t border-white/7 pt-4">
        {usable ? (
          <button
            type="button"
            onClick={onUse}
            disabled={!inStock || actionPending}
            className={`game-button w-full ${
              inStock ? '' : 'game-button-secondary'
            }`}
          >
            {inStock ? (
              <>
                <WandSparkles size={15} />
                Use item
              </>
            ) : (
              'Out of stock'
            )}
          </button>
        ) : (
          <div className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/7 bg-black/20 px-3 font-ui text-[10px] font-bold uppercase tracking-wider text-text-muted">
            <CircleDot size={13} aria-hidden="true" />
            Use during encounters
          </div>
        )}
      </div>
    </motion.article>
  );
}

function canUseItem(itemKey, pokemon) {
  if (!itemKey || !pokemon) return false;
  if (pokemon.listedForSale) return false;
  if (pokemon.activeBattle) return false;
  if (itemKey === 'rarecandy') return pokemon.level < 100;
  if (itemKey === 'potion' || itemKey === 'superpotion') {
    return pokemon.hp < pokemon.maxHp;
  }
  return false;
}

function eligibilityMessage(itemKey, pokemon) {
  if (pokemon.listedForSale) {
    return 'Recall marketplace listing before using items';
  }
  if (pokemon.activeBattle) {
    return 'Finish or retreat from active battle before using items';
  }
  if (itemKey === 'rarecandy') {
    return pokemon.level < 100 ? 'Eligible for level growth' : 'Maximum level reached';
  }
  return pokemon.hp < pokemon.maxHp ? 'Eligible for restoration' : 'Vitality already full';
}

function getPercent(value, max) {
  if (!max || max <= 0) return 0;
  return Math.min(100, Math.max(0, (value / max) * 100));
}

function capitalize(value) {
  if (!value) return 'Pokémon';
  return value.charAt(0).toUpperCase() + value.slice(1);
}
