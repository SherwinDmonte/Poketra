import { motion } from 'framer-motion';
import GameLogo from './GameLogo';

const QUOTES = [
  'Every legend begins with a single step.',
  'The wilds remember every brave trainer.',
  'A strong bond is the rarest power.',
  'Adventure is waiting beyond the next horizon.',
];

export default function LoadingScreen({ label = 'Loading your adventure' }) {
  const quote = QUOTES[Math.floor(Date.now() / 1000) % QUOTES.length];

  return (
    <div className="game-bg flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-md text-center" role="status" aria-live="polite">
        <motion.div
          className="relative mx-auto flex justify-center"
          animate={{ scale: [0.985, 1.015, 0.985], opacity: [0.86, 1, 0.86] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <div
            className="pointer-events-none absolute inset-x-[22%] inset-y-[18%] rounded-full bg-gradient-to-r from-cyan/20 via-violet/18 to-gold/20 blur-3xl"
            aria-hidden="true"
          />
          <GameLogo to={null} variant="hero" priority />
        </motion.div>

        <div
          className="relative mx-auto mt-3 h-1 w-36 overflow-hidden rounded-full bg-white/8"
          aria-hidden="true"
        >
          <motion.span
            className="absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-cyan via-violet to-gold shadow-[0_0_14px_rgba(35,230,255,.55)]"
            animate={{ x: ['-120%', '320%'] }}
            transition={{ duration: 1.45, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>

        <p className="mt-6 font-display text-sm font-semibold uppercase tracking-[0.18em] text-white">
          {label}
        </p>
        <p className="mt-2 text-xs text-text-muted">{quote}</p>
      </div>
    </div>
  );
}
