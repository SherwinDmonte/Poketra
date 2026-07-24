import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Coins,
  Gift,
  Lock,
  ScrollText,
  Sparkles,
  Star,
  Swords,
  Target,
  Trophy,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import LoadingScreen from '../components/LoadingScreen';
import PageHeader from '../components/PageHeader';
import PageTransition from '../components/PageTransition';
import { EmptyState, ErrorState } from '../components/StatePanel';
import { useAuth } from '../context/AuthContext';
import useAccessibleTabs from '../hooks/useAccessibleTabs';
import useDailyRewardStatus from '../hooks/useDailyRewardStatus';
import useUI from '../hooks/useUI';
import {
  claimDailyReward,
  claimQuest,
  getQuests,
} from '../services/questService';

const TABS = [
  { key: 'daily', label: 'Daily directives', icon: CalendarDays },
  { key: 'weekly', label: 'Weekly operation', icon: Target },
  { key: 'achievements', label: 'Milestones', icon: Trophy },
];
const TAB_KEYS = TABS.map((tab) => tab.key);

const formatCountdown = (nextClaimAt) => {
  if (!nextClaimAt) return 'Synchronizing';
  const diff = new Date(nextClaimAt).getTime() - Date.now();
  if (diff <= 0) return 'Ready now';
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

export default function Quests() {
  const [quests, setQuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [questError, setQuestError] = useState('');
  const [tab, setTab] = useState('daily');
  const [claiming, setClaiming] = useState('');
  const [claimingDaily, setClaimingDaily] = useState(false);
  const [celebration, setCelebration] = useState('');
  const [, setTick] = useState(0);
  const celebrationTimer = useRef(null);
  const { user, updateUser } = useAuth();
  const { notify, sound } = useUI();
  const {
    status: dailyStatus,
    loading: dailyLoading,
    error: dailyError,
    refresh: refreshDailyStatus,
    markClaimed: markDailyClaimed,
  } = useDailyRewardStatus();
  const { getPanelProps, getTabProps } = useAccessibleTabs({
    tabs: TAB_KEYS,
    activeTab: tab,
    idPrefix: 'quest-categories',
    onChange: (nextTab) => {
      setTab(nextTab);
      sound('click');
    },
  });

  const load = useCallback(async () => {
    setLoading(true);
    setQuestError('');
    try {
      const { data } = await getQuests();
      setQuests(data);
    } catch (error) {
      setQuests([]);
      setQuestError(
        error.response?.data?.message || 'Mission control is not responding.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!dailyStatus || dailyStatus.canClaim) return undefined;
    const timer = window.setInterval(() => {
      setTick((value) => value + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [dailyStatus]);

  useEffect(
    () => () => {
      if (celebrationTimer.current) window.clearTimeout(celebrationTimer.current);
    },
    [],
  );

  const scheduleCelebrationEnd = () => {
    if (celebrationTimer.current) window.clearTimeout(celebrationTimer.current);
    celebrationTimer.current = window.setTimeout(() => {
      setCelebration('');
      celebrationTimer.current = null;
    }, 2300);
  };

  const handleDaily = async () => {
    setClaimingDaily(true);
    try {
      const { data } = await claimDailyReward();
      markDailyClaimed(data);
      updateUser({ coins: data.coins });
      setCelebration('daily');
      sound('reward');
      notify({
        type: 'reward',
        title: 'Daily cache unlocked',
        message: `+${data.rewards.coins} coins and ${Object.values(data.rewards.items).reduce((sum, count) => sum + count, 0)} items.`,
      });
      scheduleCelebrationEnd();
    } catch (error) {
      refreshDailyStatus({ force: true }).catch(() => {});
      sound('error');
      notify({
        type: 'error',
        title: 'Cache locked',
        message: error.response?.data?.message || 'The daily cache could not be opened.',
      });
    } finally {
      setClaimingDaily(false);
    }
  };

  const handleClaimQuest = async (quest) => {
    setClaiming(quest._id);
    try {
      const { data } = await claimQuest(quest._id);
      setQuests((current) =>
        current.map((item) => (item._id === quest._id ? { ...item, claimed: true } : item)),
      );
      updateUser(data.user);
      setCelebration(quest._id);
      sound('reward');
      notify({
        type: 'reward',
        title: 'Directive rewards secured',
        message: data.message,
      });
      scheduleCelebrationEnd();
    } catch (error) {
      sound('error');
      notify({
        type: 'error',
        title: 'Reward transfer failed',
        message: error.response?.data?.message || 'Could not claim this reward.',
      });
    } finally {
      setClaiming('');
    }
  };

  const dailies = quests.filter((quest) => quest.type === 'daily');
  const weeklies = quests.filter((quest) => quest.type === 'weekly');
  const visibleQuests = tab === 'daily' ? dailies : weeklies;
  const finished = quests.filter((quest) => quest.completed).length;
  const totalProgress = useMemo(() => {
    if (!quests.length) return 0;
    return Math.round(
      quests.reduce(
        (sum, quest) => sum + Math.min(quest.progress / quest.target, 1),
        0,
      ) /
        quests.length *
        100,
    );
  }, [quests]);
  const rewardPreview = dailyStatus?.rewardPreview;

  const achievements = [
    {
      id: 'first_win',
      title: 'First blood',
      description: 'Win your first arena battle.',
      current: Math.min(user.battleWins, 1),
      target: 1,
      icon: Swords,
      unlocked: user.battleWins >= 1,
    },
    {
      id: 'veteran',
      title: 'Arena veteran',
      description: 'Secure 10 battle victories.',
      current: Math.min(user.battleWins, 10),
      target: 10,
      icon: Trophy,
      unlocked: user.battleWins >= 10,
    },
    {
      id: 'ranked',
      title: 'Rising signal',
      description: 'Reach trainer level 10.',
      current: Math.min(user.trainerLevel, 10),
      target: 10,
      icon: Star,
      unlocked: user.trainerLevel >= 10,
    },
  ];

  if (loading || (dailyLoading && !dailyStatus && !dailyError)) {
    return <LoadingScreen label="Synchronizing mission control" />;
  }

  return (
    <PageTransition className="page-shell">
      <PageHeader
        eyebrow="Mission command"
        title="Quest Operations"
        description="Complete field directives, maintain your weekly operation, and claim reward caches before their signals expire."
        actions={
          <div className="flex items-center gap-3 rounded-2xl border border-violet/20 bg-violet/[0.08] px-4 py-3">
            <ProgressRing value={totalProgress} size={48} stroke={4} />
            <div>
              <p className="hud-label">Operation sync</p>
              <p className="font-display text-lg font-bold text-violet">
                {questError ? '—' : `${finished}/${quests.length}`}
              </p>
            </div>
          </div>
        }
      />

      <section className="relative mb-6 overflow-hidden rounded-3xl border border-gold/20 bg-gradient-to-r from-[#2a2114] via-[#171925] to-[#101827] p-5 shadow-[0_22px_70px_rgba(0,0,0,.3)] sm:p-7">
            <div className="absolute -right-12 -top-20 h-56 w-56 rounded-full bg-gold/14 blur-[70px]" />
            <div className="noise" />
            <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center">
              <motion.div
                animate={{ y: [0, -7, 0], rotate: [0, 2, 0, -2, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                className="relative grid h-28 w-28 shrink-0 place-items-center rounded-3xl border border-gold/25 bg-gradient-to-br from-gold/20 to-orange-500/5 text-gold shadow-[0_0_50px_rgba(248,191,75,.12)]"
              >
                <Gift size={46} />
                {dailyStatus?.canClaim && (
                  <span className="absolute -right-2 -top-2 rounded-full border border-gold/30 bg-[#17130c] px-2 py-1 font-ui text-[9px] font-bold uppercase text-gold">
                    Ready
                  </span>
                )}
              </motion.div>
              <div className="flex-1">
                <p className="eyebrow mb-2 !text-gold">Daily supply cache</p>
                <h2 className="font-display text-2xl font-bold">Return protocol reward</h2>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
                  The reward preview below comes directly from the current server reward
                  configuration.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {rewardPreview ? (
                    <>
                      <RewardChip
                        icon={Coins}
                        label={`${rewardPreview.coins.minimum}–${rewardPreview.coins.maximum} coins`}
                      />
                      {rewardPreview.guaranteedItems.map((item) => (
                        <RewardChip
                          key={item.key}
                          icon={Target}
                          label={`${item.quantity} ${item.label}`}
                        />
                      ))}
                      {rewardPreview.chanceItems.map((item) => (
                        <RewardChip
                          key={item.key}
                          icon={Sparkles}
                          label={`${Math.round(item.chance * 100)}% chance: ${item.quantity} ${item.label}`}
                        />
                      ))}
                    </>
                  ) : (
                    <span className="text-xs text-text-muted">
                      Reward preview unavailable.
                    </span>
                  )}
                </div>
              </div>
              <div className="min-w-52">
                <div className="mb-2 flex items-center justify-center gap-2 text-xs text-text-muted">
                  <Clock3 size={14} />
                  {dailyError
                    ? 'Reward status unavailable'
                    : dailyStatus?.canClaim
                      ? 'Cache signal active'
                      : 'Next cache'}
                </div>
                {!dailyError && !dailyStatus?.canClaim && (
                  <p className="mb-3 text-center font-display text-xl font-bold tabular-nums text-gold">
                    {formatCountdown(dailyStatus?.nextClaimAt)}
                  </p>
                )}
                {dailyError && (
                  <p className="mb-3 text-center text-xs leading-relaxed text-gold">
                    {dailyError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (dailyError) {
                      refreshDailyStatus({ force: true }).catch(() => {});
                    } else {
                      handleDaily();
                    }
                  }}
                  disabled={
                    dailyLoading ||
                    claimingDaily ||
                    (!dailyError && !dailyStatus?.canClaim)
                  }
                  className="game-button w-full !border-gold/40 !bg-gradient-to-r !from-amber-600 !to-orange-500"
                >
                  <Gift size={16} />
                  {dailyLoading
                    ? 'Synchronizing…'
                    : claimingDaily
                      ? 'Opening…'
                      : dailyError
                        ? 'Retry status'
                        : dailyStatus?.canClaim
                          ? 'Open cache'
                          : 'Cache secured'}
                </button>
              </div>
            </div>
      </section>

          {questError ? (
            <ErrorState message={questError} onRetry={load} />
          ) : (
            <>
          <div
            className="mb-6 grid grid-cols-3 gap-1 rounded-2xl border border-white/7 bg-black/20 p-1.5"
            role="tablist"
            aria-label="Quest categories"
          >
            {TABS.map(({ key, label, icon: Icon }, index) => (
              <button
                key={key}
                type="button"
                {...getTabProps(key, index)}
                className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-2 font-ui text-[9px] font-bold uppercase tracking-wider transition sm:text-xs ${
                  tab === key
                    ? 'border border-violet/25 bg-violet/12 text-violet shadow-[0_0_26px_rgba(139,92,246,.08)]'
                    : 'text-text-muted hover:bg-white/[0.035] hover:text-white'
                }`}
              >
                <Icon size={15} />
                <span className="hidden sm:inline">{label}</span>
                <span className="sm:hidden">{key}</span>
              </button>
            ))}
          </div>

          {TAB_KEYS.map((panelTab) => (
          <div
            key={panelTab}
            hidden={panelTab !== tab}
            {...getPanelProps(panelTab)}
          >
            {panelTab === tab && (tab !== 'achievements' ? (
              visibleQuests.length ? (
                <div className="grid gap-4 lg:grid-cols-2">
                  {visibleQuests.map((quest, index) => (
                    <QuestCard
                      key={quest._id}
                      quest={quest}
                      index={index}
                      claiming={claiming === quest._id}
                      onClaim={() => handleClaimQuest(quest)}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={ScrollText}
                  title="No directives detected"
                  message="Mission control will transmit a new operation when one becomes available."
                />
              )
            ) : (
              <div className="grid gap-4 md:grid-cols-3">
                {achievements.map((achievement, index) => (
                  <motion.article
                    key={achievement.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.06 }}
                    className={`glass-card relative overflow-hidden rounded-3xl p-5 ${
                      achievement.unlocked ? 'border-gold/25' : ''
                    }`}
                  >
                    <div className={`mb-5 inline-flex rounded-2xl border p-3 ${
                      achievement.unlocked
                        ? 'border-gold/25 bg-gold/10 text-gold'
                        : 'border-white/7 bg-white/[0.025] text-text-muted'
                    }`}>
                      {achievement.unlocked ? <achievement.icon size={24} /> : <Lock size={24} />}
                    </div>
                    <h2 className="font-display font-bold">{achievement.title}</h2>
                    <p className="mt-1 min-h-10 text-sm text-text-muted">{achievement.description}</p>
                    <div className="mt-5">
                      <div className="mb-1.5 flex justify-between text-[10px] text-text-muted">
                        <span>{achievement.unlocked ? 'Unlocked' : 'Progress'}</span>
                        <span>{achievement.current}/{achievement.target}</span>
                      </div>
                      <div className="progress-track">
                        <div
                          className={achievement.unlocked ? 'h-full rounded-full bg-gradient-to-r from-gold to-orange-400' : 'progress-fill'}
                          style={{ width: `${Math.min(100, achievement.current / achievement.target * 100)}%` }}
                        />
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
            ))}
          </div>
          ))}
        </>
      )}

      <AnimatePresence>
        {celebration && (
          <motion.div
            className="pointer-events-none fixed inset-0 z-[120] overflow-hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {Array.from({ length: 28 }).map((_, index) => (
              <motion.span
                key={index}
                className={`absolute top-[-2rem] h-2.5 w-2.5 rounded-sm ${
                  index % 3 === 0 ? 'bg-gold' : index % 3 === 1 ? 'bg-cyan' : 'bg-violet'
                }`}
                style={{ left: `${(index * 37) % 100}%` }}
                animate={{
                  y: ['0vh', '105vh'],
                  x: [0, index % 2 ? 80 : -80],
                  rotate: [0, index % 2 ? 540 : -540],
                }}
                transition={{ duration: 1.6 + index % 5 * 0.12, ease: 'easeIn' }}
              />
            ))}
            <motion.div
              initial={{ opacity: 0, scale: 0.6, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.1 }}
              className="glass-panel absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-3xl border-gold/30 px-10 py-8 text-center shadow-[0_0_100px_rgba(248,191,75,.2)]"
            >
              <CheckCircle2 size={48} className="mx-auto text-gold" />
              <p className="mt-4 font-display text-xl font-bold">Rewards secured</p>
              <p className="mt-1 text-sm text-text-muted">Mission control has updated your account.</p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
}

function QuestCard({ quest, index, claiming, onClaim }) {
  const progress = Math.min(100, quest.progress / quest.target * 100);
  const itemRewards = quest.rewards.items ? Object.entries(quest.rewards.items) : [];

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.055 }}
      className={`glass-card relative overflow-hidden rounded-3xl p-5 sm:p-6 ${
        quest.completed && !quest.claimed
          ? 'border-gold/35 shadow-[0_0_38px_rgba(248,191,75,.08)]'
          : quest.claimed
            ? 'border-leaf/20'
            : ''
      }`}
    >
      <div className={`absolute left-0 top-0 h-full w-1 ${
        quest.claimed ? 'bg-leaf' : quest.completed ? 'bg-gold' : quest.type === 'daily' ? 'bg-cyan' : 'bg-violet'
      }`} />
      <div className="flex items-start gap-4">
        <ProgressRing
          value={progress}
          size={62}
          stroke={5}
          color={quest.completed ? '#f8bf4b' : quest.type === 'daily' ? '#23e6ff' : '#8b5cf6'}
          label={`${quest.progress}/${quest.target}`}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display font-bold">{quest.title}</h2>
            {quest.claimed && (
              <span className="rounded-full bg-leaf/10 px-2 py-0.5 font-ui text-[9px] font-bold uppercase tracking-wider text-leaf">
                Secured
              </span>
            )}
            {quest.completed && !quest.claimed && (
              <span className="rounded-full bg-gold/10 px-2 py-0.5 font-ui text-[9px] font-bold uppercase tracking-wider text-gold">
                Complete
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-text-muted">{quest.description}</p>
        </div>
      </div>

      <div className="mt-5">
        <div className="progress-track !h-2">
          <div
            className={quest.completed ? 'h-full rounded-full bg-gradient-to-r from-gold to-orange-400' : 'progress-fill'}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-4 border-t border-white/6 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="hud-label mb-2">Operation rewards</p>
          <div className="flex flex-wrap gap-2">
            {quest.rewards.xp > 0 && <RewardChip icon={Sparkles} label={`${quest.rewards.xp} XP`} compact />}
            {quest.rewards.coins > 0 && <RewardChip icon={Coins} label={`${quest.rewards.coins} coins`} compact />}
            {itemRewards.map(([item, quantity]) => (
              <RewardChip key={item} icon={Gift} label={`${quantity} ${item}`} compact />
            ))}
          </div>
        </div>
        {quest.completed && !quest.claimed && (
          <button type="button" onClick={onClaim} disabled={claiming} className="game-button shrink-0 !border-gold/40 !bg-gradient-to-r !from-amber-600 !to-orange-500">
            <Gift size={15} />
            {claiming ? 'Transferring…' : 'Claim reward'}
          </button>
        )}
        {quest.claimed && (
          <span className="flex items-center gap-2 font-ui text-xs font-bold uppercase tracking-wider text-leaf">
            <Check size={15} /> Transfer complete
          </span>
        )}
      </div>
    </motion.article>
  );
}

function RewardChip({ icon: Icon, label, compact = false }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-lg border border-white/7 bg-black/20 text-text-muted ${
      compact ? 'px-2 py-1 text-[9px]' : 'px-3 py-1.5 text-xs'
    }`}>
      <Icon size={compact ? 11 : 13} className="text-gold" />
      {label}
    </span>
  );
}

function ProgressRing({ value, size = 56, stroke = 5, color = '#8b5cf6', label }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const normalized = Math.max(0, Math.min(100, value));
  const offset = circumference - normalized / 100 * circumference;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,.07)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeLinecap="round"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          style={{ filter: `drop-shadow(0 0 5px ${color}66)` }}
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center font-display text-[10px] font-bold text-white">
        {label || `${Math.round(normalized)}%`}
      </span>
    </div>
  );
}
