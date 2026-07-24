import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  WalletCards,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import GameModal from '../components/GameModal';
import LoadingScreen from '../components/LoadingScreen';
import PageHeader from '../components/PageHeader';
import PageTransition from '../components/PageTransition';
import { ErrorState } from '../components/StatePanel';
import { useAuth } from '../context/AuthContext';
import useAccessibleTabs from '../hooks/useAccessibleTabs';
import useUI from '../hooks/useUI';
import { buyItem, getShopItems } from '../services/shopService';

const CATEGORY_LABELS = {
  all: 'All wares',
  ball: 'Capture gear',
  healing: 'Recovery',
  special: 'Rare goods',
};

const CATEGORY_ICONS = {
  all: Store,
  ball: ShieldCheck,
  healing: PackageCheck,
  special: Sparkles,
};

const ITEM_ART = {
  pokeball: { icon: '◉', gradient: 'from-red-500/30 to-slate-950' },
  greatball: { icon: '◆', gradient: 'from-blue-500/30 to-slate-950' },
  ultraball: { icon: '✦', gradient: 'from-gold/30 to-slate-950' },
  potion: { icon: '†', gradient: 'from-pink-500/25 to-slate-950' },
  superpotion: { icon: '✚', gradient: 'from-violet/30 to-slate-950' },
  rarecandy: { icon: '◇', gradient: 'from-cyan/25 via-violet/20 to-slate-950' },
};

export default function Shop() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [category, setCategory] = useState('all');
  const [quantities, setQuantities] = useState({});
  const [selectedItem, setSelectedItem] = useState(null);
  const [buying, setBuying] = useState(false);
  const [purchaseBurst, setPurchaseBurst] = useState(null);
  const purchaseTimer = useRef(null);
  const { user, updateUser } = useAuth();
  const { notify, sound } = useUI();

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const { data } = await getShopItems();
      setItems(data);
      setQuantities(
        data.reduce((quantitiesByItem, item) => {
          quantitiesByItem[item.key] = 1;
          return quantitiesByItem;
        }, {}),
      );
    } catch (error) {
      setLoadError(error.response?.data?.message || 'The quartermaster is currently unavailable.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const categories = useMemo(
    () => ['all', ...new Set(items.map((item) => item.category))],
    [items],
  );

  const visibleItems = useMemo(
    () => items.filter((item) => category === 'all' || item.category === category),
    [category, items],
  );
  const { getPanelProps, getTabProps } = useAccessibleTabs({
    tabs: categories,
    activeTab: category,
    idPrefix: 'shop-categories',
    onChange: (nextCategory) => {
      setCategory(nextCategory);
      sound('click');
    },
  });

  useEffect(
    () => () => {
      if (purchaseTimer.current) window.clearTimeout(purchaseTimer.current);
    },
    [],
  );

  const updateQuantity = (itemKey, delta) => {
    sound('click');
    setQuantities((current) => ({
      ...current,
      [itemKey]: Math.max(1, Math.min(99, (current[itemKey] || 1) + delta)),
    }));
  };

  const openConfirm = (item) => {
    sound('click');
    setSelectedItem(item);
  };

  const confirmPurchase = async () => {
    if (!selectedItem) return;
    const quantity = quantities[selectedItem.key] || 1;
    const total = selectedItem.cost * quantity;

    if (user.coins < total) {
      sound('error');
      notify({
        type: 'error',
        title: 'Insufficient coin reserve',
        message: `You need ${total - user.coins} more coins for this order.`,
      });
      return;
    }

    setBuying(true);
    try {
      const { data } = await buyItem(selectedItem.key, quantity);
      updateUser({ coins: data.coins });
      setPurchaseBurst({ item: selectedItem, quantity });
      setSelectedItem(null);
      sound('reward');
      notify({
        type: 'success',
        title: 'Supplies acquired',
        message: data.message,
      });
      if (purchaseTimer.current) window.clearTimeout(purchaseTimer.current);
      purchaseTimer.current = window.setTimeout(() => {
        setPurchaseBurst(null);
        purchaseTimer.current = null;
      }, 2200);
    } catch (error) {
      sound('error');
      notify({
        type: 'error',
        title: 'Purchase rejected',
        message: error.response?.data?.message || 'The order could not be completed.',
      });
    } finally {
      setBuying(false);
    }
  };

  if (loading) return <LoadingScreen label="Opening the quartermaster" />;

  return (
    <PageTransition className="page-shell">
      <PageHeader
        eyebrow="Outpost quartermaster"
        title="The Aether Exchange"
        description="Battle-tested supplies, capture technology, and rare catalysts for trainers headed beyond the walls."
        actions={
          <div className="flex items-center gap-3 rounded-2xl border border-gold/20 bg-gold/[0.07] px-4 py-3">
            <div className="rounded-xl bg-gold/10 p-2 text-gold">
              <Coins size={20} />
            </div>
            <div>
              <p className="hud-label">Coin reserve</p>
              <p className="font-display text-xl font-bold text-gold">{user.coins.toLocaleString()}</p>
            </div>
          </div>
        }
      >
        <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-text-muted">
          <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-leaf" /> Server-priced supplies</span>
          <span className="flex items-center gap-1.5"><WalletCards size={14} className="text-cyan" /> Instant delivery</span>
        </div>
      </PageHeader>

      {loadError ? (
        <ErrorState message={loadError} onRetry={load} />
      ) : (
        <>
          <section className="glass-card relative mb-6 overflow-hidden rounded-3xl border-gold/10 p-5 sm:p-6">
            <div className="absolute inset-0 bg-gradient-to-r from-gold/[0.055] via-transparent to-cyan/[0.035]" />
            <div className="absolute -right-12 -top-20 h-48 w-48 rounded-full bg-gold/10 blur-3xl" />
            <div className="relative flex flex-col gap-5 md:flex-row md:items-center">
              <motion.div
                animate={{ y: [0, -5, 0], rotate: [0, -1, 0, 1, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                className="grid h-24 w-24 shrink-0 place-items-center rounded-3xl border border-gold/20 bg-gradient-to-br from-gold/15 to-orange-500/5 text-5xl shadow-[0_0_40px_rgba(248,191,75,.08)]"
                aria-hidden="true"
              >
                🧙
              </motion.div>
              <div className="flex-1">
                <p className="eyebrow mb-2">Merchant transmission</p>
                <h2 className="font-display text-xl font-bold sm:text-2xl">
                  “A prepared trainer is a living trainer.”
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
                  Every item is calibrated for field use. Select a quantity, review the requisition,
                  and your supplies will be transferred directly to your inventory.
                </p>
              </div>
              <div className="hidden rounded-2xl border border-white/7 bg-black/20 px-5 py-4 text-center lg:block">
                <p className="font-display text-2xl font-bold text-leaf">{items.length}</p>
                <p className="hud-label mt-1">Supplies stocked</p>
              </div>
            </div>
          </section>

          <div className="mb-6 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Shop categories">
            {categories.map((key, index) => {
              const Icon = CATEGORY_ICONS[key] || ShoppingBag;
              return (
                <button
                  key={key}
                  type="button"
                  {...getTabProps(key, index)}
                  className={`flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2.5 font-ui text-xs font-bold uppercase tracking-wider transition ${
                    category === key
                      ? 'border-cyan/30 bg-cyan/10 text-cyan shadow-[0_0_22px_rgba(35,230,255,.07)]'
                      : 'border-white/8 bg-white/[0.025] text-text-muted hover:border-white/15 hover:text-white'
                  }`}
                >
                  <Icon size={15} />
                  {CATEGORY_LABELS[key] || key}
                </button>
              );
            })}
          </div>

          {categories.map((panelCategory) => (
            <section
              key={panelCategory}
              className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
              hidden={panelCategory !== category}
              {...getPanelProps(panelCategory)}
            >
            {panelCategory === category && visibleItems.map((item, index) => {
              const quantity = quantities[item.key] || 1;
              const total = item.cost * quantity;
              const canAfford = user.coins >= total;
              const art = ITEM_ART[item.key] || ITEM_ART.pokeball;

              return (
                <motion.article
                  key={item.key}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.045 }}
                  className="glass-card glass-card-hover group rounded-3xl p-4"
                >
                  <div className={`relative flex min-h-44 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br ${art.gradient}`}>
                    <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_center,white_1px,transparent_1px)] [background-size:20px_20px]" />
                    <div className="absolute h-28 w-28 rounded-full bg-white/[0.055] blur-2xl transition group-hover:scale-125" />
                    <motion.span
                      className="relative z-10 font-display text-7xl font-bold text-white drop-shadow-[0_12px_18px_rgba(0,0,0,.5)]"
                      whileHover={{ rotate: 8, scale: 1.12 }}
                    >
                      {art.icon}
                    </motion.span>
                    <span className="absolute right-3 top-3 rounded-full border border-white/10 bg-black/30 px-2.5 py-1 font-ui text-[9px] font-bold uppercase tracking-wider text-white/65 backdrop-blur">
                      {CATEGORY_LABELS[item.category]}
                    </span>
                  </div>

                  <div className="px-1 pb-1 pt-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="font-display text-base font-bold">{item.name}</h2>
                        <p className="mt-1 min-h-10 text-xs leading-relaxed text-text-muted">
                          {item.description}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-display text-lg font-bold text-gold">{item.cost}</p>
                        <p className="hud-label">Coins</p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-3">
                      <div className="flex items-center rounded-xl border border-white/9 bg-black/20">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, -1)}
                          disabled={quantity <= 1}
                          className="grid h-10 w-10 place-items-center text-text-muted transition hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:text-text-muted"
                          aria-label={`Decrease ${item.name} quantity`}
                        >
                          <ChevronLeft size={15} />
                        </button>
                        <span className="w-8 text-center font-display text-sm font-bold" aria-live="polite">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, 1)}
                          disabled={quantity >= 99}
                          className="grid h-10 w-10 place-items-center text-text-muted transition hover:text-white disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:text-text-muted"
                          aria-label={`Increase ${item.name} quantity`}
                        >
                          <ChevronRight size={15} />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => openConfirm(item)}
                        className={`game-button flex-1 ${!canAfford ? 'game-button-secondary !text-ember' : ''}`}
                        aria-label={`Buy ${quantity} ${item.name} for ${total} coins`}
                      >
                        <ShoppingBag size={15} />
                        {canAfford ? `${total} coins` : `Need ${total}`}
                      </button>
                    </div>
                  </div>
                </motion.article>
              );
            })}
            </section>
          ))}
        </>
      )}

      <GameModal
        open={Boolean(selectedItem)}
        onClose={() => !buying && setSelectedItem(null)}
        title="Confirm requisition"
        description="Review the order before transferring coins."
        footer={
          <div className="flex gap-3">
            <button
              type="button"
              className="game-button game-button-secondary flex-1"
              onClick={() => setSelectedItem(null)}
              disabled={buying}
            >
              Cancel
            </button>
            <button
              type="button"
              className="game-button flex-1"
              onClick={confirmPurchase}
              disabled={
                buying ||
                !selectedItem ||
                user.coins < selectedItem.cost * (quantities[selectedItem.key] || 1)
              }
            >
              {buying ? 'Transferring…' : 'Confirm purchase'}
            </button>
          </div>
        }
      >
        {selectedItem && (
          <div>
            <div className="flex items-center gap-4 rounded-2xl border border-white/7 bg-white/[0.025] p-4">
              <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-ocean/15 to-violet/15 font-display text-3xl font-bold">
                {ITEM_ART[selectedItem.key]?.icon || '◉'}
              </div>
              <div className="flex-1">
                <p className="font-display font-bold">{selectedItem.name}</p>
                <p className="text-sm text-text-muted">
                  Quantity: {quantities[selectedItem.key] || 1}
                </p>
              </div>
              <div className="text-right">
                <p className="font-display text-xl font-bold text-gold">
                  {selectedItem.cost * (quantities[selectedItem.key] || 1)}
                </p>
                <p className="hud-label">Total coins</p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between rounded-xl bg-black/20 px-4 py-3 text-sm">
              <span className="text-text-muted">Balance after purchase</span>
              <span
                className={`font-display font-bold ${
                  user.coins >= selectedItem.cost * (quantities[selectedItem.key] || 1)
                    ? 'text-leaf'
                    : 'text-ember'
                }`}
              >
                {user.coins - selectedItem.cost * (quantities[selectedItem.key] || 1)} coins
              </span>
            </div>
          </div>
        )}
      </GameModal>

      <AnimatePresence>
        {purchaseBurst && (
          <motion.div
            className="pointer-events-none fixed inset-0 z-[110] grid place-items-center bg-black/25 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              initial={{ scale: 0.55, opacity: 0, rotate: -8 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 1.12, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className="glass-panel relative overflow-hidden rounded-3xl border-leaf/30 px-10 py-8 text-center shadow-[0_0_80px_rgba(45,226,166,.18)]"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-leaf/10 to-cyan/5" />
              <motion.div
                className="relative mx-auto grid h-16 w-16 place-items-center rounded-full bg-leaf text-midnight"
                initial={{ scale: 0 }}
                animate={{ scale: 1, rotate: 360 }}
                transition={{ delay: 0.12, type: 'spring' }}
              >
                <Check size={30} strokeWidth={3} />
              </motion.div>
              <p className="relative mt-4 font-display text-xl font-bold">Requisition complete</p>
              <p className="relative mt-1 text-sm text-text-muted">
                {purchaseBurst.quantity}× {purchaseBurst.item.name} delivered
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}
