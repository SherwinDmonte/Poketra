import { Outlet } from 'react-router-dom';
import MobileNav from '../components/MobileNav';
import Sidebar from '../components/Sidebar';
import TopHud from '../components/TopHud';
import useUI from '../hooks/useUI';

export default function AppLayout() {
  const { sidebarCollapsed, effectsEnabled } = useUI();

  return (
    <div className={`game-bg min-h-screen ${effectsEnabled ? '' : 'effects-off'}`}>
      <Sidebar />
      <TopHud />
      <main
        className={`min-h-screen pt-[var(--hud-height)] transition-[padding] duration-300 ${
          sidebarCollapsed ? 'lg:pl-[5rem]' : 'lg:pl-[var(--sidebar-width)]'
        }`}
      >
        <Outlet />
      </main>
      <MobileNav />
    </div>
  );
}
