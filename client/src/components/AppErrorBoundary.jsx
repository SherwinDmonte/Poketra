import { Component } from 'react';
import { House, RefreshCw, ShieldAlert } from 'lucide-react';
import GameLogo from './GameLogo';

const hasStoredSession = () => {
  try {
    return Boolean(localStorage.getItem('poketra_token'));
  } catch {
    return false;
  }
};

export default class AppErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;

    const hasSession = hasStoredSession();
    const recoveryPath = hasSession ? '/dashboard' : '/login';
    const recoveryLabel = hasSession ? 'Return to command' : 'Return to login';

    return (
      <main className="relative grid min-h-screen place-items-center overflow-hidden bg-[#050914] px-5 py-12 text-center">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{ backgroundImage: "url('/assets/poketra-world.jpg')" }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-[radial-gradient(circle_at_50%_25%,rgba(255,73,108,.12),transparent_32%),linear-gradient(180deg,rgba(5,9,20,.45),#050914_78%)]"
          aria-hidden="true"
        />
        <section
          className="glass-panel relative z-10 w-full max-w-xl rounded-[2rem] border-ember/20 px-6 py-9 shadow-[0_30px_100px_rgba(0,0,0,.55)] sm:px-10"
          aria-labelledby="application-error-title"
          role="alert"
        >
          <GameLogo to={null} variant="standard" className="mx-auto" priority />
          <div className="mx-auto mt-7 grid h-16 w-16 place-items-center rounded-2xl border border-ember/25 bg-ember/10 text-ember">
            <ShieldAlert size={30} aria-hidden="true" />
          </div>
          <p className="eyebrow mt-6 justify-center before:hidden">Rift stabilization required</p>
          <h1 id="application-error-title" className="mt-2 font-display text-2xl font-bold sm:text-3xl">
            Poketra encountered an unexpected fault
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-text-muted">
            Your saved progress has not been removed. Reload the interface, or return through a
            fresh application route.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              className="game-button"
              onClick={() => window.location.reload()}
            >
              <RefreshCw size={16} aria-hidden="true" />
              Reload Poketra
            </button>
            <a href={recoveryPath} className="game-button game-button-secondary">
              <House size={16} aria-hidden="true" />
              {recoveryLabel}
            </a>
          </div>
        </section>
      </main>
    );
  }
}
