import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import useUI from '../hooks/useUI';

const STYLES = {
  success: {
    icon: CheckCircle2,
    color: 'text-leaf',
    border: 'border-leaf/30',
    glow: 'shadow-[0_0_34px_rgba(45,226,166,0.12)]',
  },
  error: {
    icon: AlertTriangle,
    color: 'text-ember',
    border: 'border-ember/30',
    glow: 'shadow-[0_0_34px_rgba(255,73,108,0.12)]',
  },
  warning: {
    icon: AlertTriangle,
    color: 'text-gold',
    border: 'border-gold/30',
    glow: 'shadow-[0_0_34px_rgba(248,191,75,0.12)]',
  },
  reward: {
    icon: Sparkles,
    color: 'text-gold',
    border: 'border-gold/30',
    glow: 'shadow-[0_0_34px_rgba(248,191,75,0.12)]',
  },
  info: {
    icon: Info,
    color: 'text-cyan',
    border: 'border-cyan/30',
    glow: 'shadow-[0_0_34px_rgba(35,230,255,0.12)]',
  },
};

export default function ToastViewport() {
  const { toasts, dismissToast } = useUI();

  return (
    <div
      className="fixed top-4 right-4 z-[100] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-3"
      aria-live="polite"
      aria-atomic="false"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const style = STYLES[toast.type] || STYLES.info;
          const Icon = style.icon;
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, x: 36, scale: 0.94 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className={`glass-panel flex items-start gap-3 rounded-2xl border p-4 ${style.border} ${style.glow}`}
              role="status"
            >
              <div className={`mt-0.5 rounded-xl bg-white/5 p-2 ${style.color}`}>
                <Icon size={18} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                {toast.title && (
                  <p className="font-display text-sm font-bold text-white">{toast.title}</p>
                )}
                {toast.message && (
                  <p className="mt-0.5 text-sm leading-relaxed text-text-muted">{toast.message}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="rounded-lg p-1 text-text-muted transition hover:bg-white/5 hover:text-white"
                aria-label="Dismiss notification"
              >
                <X size={16} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

