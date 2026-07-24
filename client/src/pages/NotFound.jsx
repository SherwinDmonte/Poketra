import { Compass, Home, MapPinOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import GameLogo from '../components/GameLogo';
import PageTransition from '../components/PageTransition';

export default function NotFound() {
  return (
    <div className="cinematic-backdrop relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12">
      <div className="absolute inset-0 bg-[#050912]/35" />
      <div className="noise" />
      <PageTransition className="relative z-10 w-full max-w-xl text-center">
        <GameLogo to="/dashboard" priority />
        <div className="glass-panel mt-8 rounded-[2rem] p-7 sm:p-10">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl border border-cyan/20 bg-cyan/[0.07] text-cyan shadow-[0_0_40px_rgba(35,230,255,.1)]">
            <MapPinOff size={34} />
          </div>
          <p className="mt-6 font-display text-6xl font-bold text-gradient">404</p>
          <h1 className="mt-3 font-display text-2xl font-bold">Signal lost beyond the map</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-text-muted">
            This route is outside the known Poketra world. Return to command or begin a fresh expedition.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/dashboard" className="game-button">
              <Home size={16} />
              Return to command
            </Link>
            <Link to="/explore" className="game-button game-button-secondary">
              <Compass size={16} />
              Explore wilds
            </Link>
          </div>
        </div>
      </PageTransition>
    </div>
  );
}
