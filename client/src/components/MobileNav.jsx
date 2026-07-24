import { Backpack, Compass, Gauge, Menu, Shield, Swords } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import useUI from '../hooks/useUI';

const ITEMS = [
  { to: '/dashboard', label: 'Home', icon: Gauge },
  { to: '/explore', label: 'Explore', icon: Compass },
  { to: '/battle', label: 'Battle', icon: Swords },
  { to: '/collection', label: 'Vault', icon: Shield },
  { to: '/inventory', label: 'Bag', icon: Backpack },
];

export default function MobileNav() {
  const { sidebarOpen, setSidebarOpen, sound } = useUI();

  return (
    <nav
      className="fixed inset-x-3 bottom-3 z-50 grid grid-cols-6 rounded-2xl border border-white/10 bg-[#0a111f]/92 p-1.5 shadow-2xl backdrop-blur-2xl lg:hidden"
      aria-label="Mobile game navigation"
    >
      {ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={() => sound('click')}
          className={({ isActive }) =>
            `flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl transition ${
              isActive ? 'bg-ocean/14 text-cyan' : 'text-text-muted hover:text-white'
            }`
          }
        >
          <Icon size={17} />
          <span className="font-ui text-[8px] font-bold uppercase tracking-wide">{label}</span>
        </NavLink>
      ))}
      <button
        type="button"
        onClick={() => {
          sound('click');
          setSidebarOpen(true);
        }}
        className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl text-text-muted transition hover:text-white"
        aria-controls="mobile-game-navigation"
        aria-expanded={sidebarOpen}
        aria-label="Open more navigation"
      >
        <Menu size={18} />
        <span className="font-ui text-[8px] font-bold uppercase tracking-wide">More</span>
      </button>
    </nav>
  );
}
