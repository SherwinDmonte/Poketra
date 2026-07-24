import { LogOut, RefreshCw, WifiOff } from 'lucide-react';
import GameLogo from './GameLogo';

export default function SessionRecovery({ message, onRetry, onSignOut }) {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-[#050914] px-5 py-12 text-center">
      <div
        className="absolute inset-0 bg-cover bg-center opacity-20"
        style={{ backgroundImage: "url('/assets/poketra-world.jpg')" }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-[radial-gradient(circle_at_50%_25%,rgba(35,230,255,.12),transparent_34%),linear-gradient(180deg,rgba(5,9,20,.4),#050914_78%)]"
        aria-hidden="true"
      />

      <section
        className="glass-panel relative z-10 w-full max-w-xl rounded-[2rem] border-cyan/15 px-6 py-9 shadow-[0_30px_100px_rgba(0,0,0,.5)] sm:px-10"
        aria-labelledby="session-recovery-title"
        role="alert"
      >
        <GameLogo to={null} variant="standard" className="mx-auto" priority />
        <div className="mx-auto mt-7 grid h-16 w-16 place-items-center rounded-2xl border border-gold/25 bg-gold/10 text-gold">
          <WifiOff size={30} aria-hidden="true" />
        </div>
        <p className="eyebrow mt-6 justify-center before:hidden">Trainer link interrupted</p>
        <h1 id="session-recovery-title" className="mt-2 font-display text-2xl font-bold sm:text-3xl">
          Your session could not be verified
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-text-muted">
          {message ||
            'Your saved credentials are still intact. Check the API connection and try the verification again.'}
        </p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" className="game-button" onClick={onRetry}>
            <RefreshCw size={16} aria-hidden="true" />
            Retry connection
          </button>
          <button
            type="button"
            className="game-button game-button-secondary"
            onClick={onSignOut}
          >
            <LogOut size={16} aria-hidden="true" />
            Sign out and log in
          </button>
        </div>
      </section>
    </main>
  );
}
