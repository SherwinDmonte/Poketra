import {
  Backpack,
  ChevronLeft,
  Compass,
  Crown,
  Gauge,
  LogOut,
  Menu,
  ScrollText,
  Settings,
  Shield,
  ShoppingBag,
  Store,
  Swords,
  UserRound,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import useUI from '../hooks/useUI';
import GameLogo from './GameLogo';

const GROUPS = [
  {
    label: 'Adventure',
    links: [
      { to: '/dashboard', label: 'Command Center', icon: Gauge },
      { to: '/explore', label: 'Explore Wilds', icon: Compass },
      { to: '/battle', label: 'Battle Arena', icon: Swords },
      { to: '/collection', label: 'Pokédex Vault', icon: Shield },
    ],
  },
  {
    label: 'Outpost',
    links: [
      { to: '/inventory', label: 'Inventory', icon: Backpack },
      { to: '/shop', label: 'Item Shop', icon: ShoppingBag },
      { to: '/marketplace', label: 'Marketplace', icon: Store },
      { to: '/quests', label: 'Quest Log', icon: ScrollText },
      { to: '/leaderboard', label: 'Hall of Fame', icon: Crown },
    ],
  },
  {
    label: 'Trainer',
    links: [
      { to: '/profile', label: 'Profile', icon: UserRound },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

function NavigationContent({ mobile = false }) {
  const {
    sidebarCollapsed,
    setSidebarCollapsed,
    setSidebarOpen,
    sound,
  } = useUI();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const compact = sidebarCollapsed && !mobile;

  const handleLogout = () => {
    sound('click');
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-full flex-col">
      <div
        className={`flex h-[var(--hud-height)] items-center border-b border-white/6 px-4 ${
          compact ? 'justify-center' : 'justify-between'
        }`}
      >
        <GameLogo
          compact={compact}
          variant="nav"
          priority
          onClick={mobile ? () => setSidebarOpen(false) : undefined}
        />
        {mobile && (
          <button
            type="button"
            className="icon-button !h-9 !w-9"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X size={17} />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="Game navigation">
        {GROUPS.map((group) => (
          <div key={group.label} className="mb-6">
            {!compact && (
              <p className="mb-2 px-3 font-ui text-[9px] font-bold uppercase tracking-[0.18em] text-slate-500">
                {group.label}
              </p>
            )}
            <div className="space-y-1">
              {group.links.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => {
                    sound('click');
                    if (mobile) setSidebarOpen(false);
                  }}
                  title={compact ? label : undefined}
                  className={({ isActive }) =>
                    `group relative flex min-h-11 items-center rounded-xl transition ${
                      compact ? 'justify-center px-2' : 'gap-3 px-3'
                    } ${
                      isActive
                        ? 'bg-gradient-to-r from-ocean/20 to-violet/10 text-white shadow-[inset_0_0_0_1px_rgba(35,230,255,.2),0_0_24px_rgba(35,230,255,.05)]'
                        : 'text-text-muted hover:bg-white/[0.045] hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId={mobile ? 'mobile-nav-active' : 'desktop-nav-active'}
                          className="absolute left-0 h-6 w-0.5 rounded-full bg-cyan shadow-[0_0_10px_#23e6ff]"
                        />
                      )}
                      <Icon
                        size={18}
                        className={`shrink-0 transition ${
                          isActive ? 'text-cyan' : 'group-hover:text-cyan'
                        }`}
                        aria-hidden="true"
                      />
                      {!compact && (
                        <span className="truncate font-ui text-sm font-semibold tracking-wide">
                          {label}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/6 p-3">
        <button
          type="button"
          onClick={handleLogout}
          title={compact ? 'Logout' : undefined}
          className={`flex min-h-11 w-full items-center rounded-xl text-text-muted transition hover:bg-ember/10 hover:text-ember ${
            compact ? 'justify-center' : 'gap-3 px-3'
          }`}
        >
          <LogOut size={18} />
          {!compact && <span className="font-ui text-sm font-semibold">Exit Game</span>}
        </button>
        {!mobile && (
          <button
            type="button"
            onClick={() => setSidebarCollapsed((value) => !value)}
            title={compact ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`mt-1 flex min-h-9 w-full items-center rounded-xl text-slate-500 transition hover:bg-white/[0.04] hover:text-white ${
              compact ? 'justify-center' : 'gap-3 px-3'
            }`}
          >
            {compact ? <Menu size={16} /> : <ChevronLeft size={16} />}
            {!compact && <span className="font-ui text-xs font-semibold">Collapse</span>}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Sidebar() {
  const { sidebarOpen, sidebarCollapsed, setSidebarOpen } = useUI();
  const mobileDrawerRef = useRef(null);

  useEffect(() => {
    if (!sidebarOpen) return undefined;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusDrawer = window.requestAnimationFrame(() => {
      mobileDrawerRef.current
        ?.querySelector('button[aria-label="Close navigation"]')
        ?.focus();
    });

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setSidebarOpen(false);
        return;
      }

      if (event.key !== 'Tab') return;
      const focusable = Array.from(
        mobileDrawerRef.current?.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) || [],
      ).filter((element) => element.getClientRects().length > 0);

      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusDrawer);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, [setSidebarOpen, sidebarOpen]);

  return (
    <>
      <aside
        className={`fixed inset-y-0 left-0 z-50 hidden border-r border-white/7 bg-[#080d17]/92 shadow-2xl backdrop-blur-2xl transition-[width] duration-300 lg:block ${
          sidebarCollapsed ? 'w-[5rem]' : 'w-[var(--sidebar-width)]'
        }`}
      >
        <NavigationContent />
      </aside>

      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Close navigation"
              className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              ref={mobileDrawerRef}
              id="mobile-game-navigation"
              role="dialog"
              aria-modal="true"
              aria-label="Game navigation"
              className="fixed inset-y-0 left-0 z-[80] w-[min(18rem,86vw)] border-r border-white/8 bg-[#080d17]/98 shadow-2xl backdrop-blur-2xl lg:hidden"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 340, damping: 34 }}
            >
              <NavigationContent mobile />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
