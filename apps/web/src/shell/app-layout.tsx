import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { CalculatorWidget } from '@/shared/ui/calculator-widget';
import { useCalculator } from '@/shared/ui/calculator-store';
import { ToastHost } from '@/shared/ui/toast';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

export function AppLayout() {
  const [open, setOpen] = useState(() => typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(min-width: 960px)').matches);
  const { pathname } = useLocation();
  const calculatorOpen = useCalculator((s) => s.open);

  // On a narrow screen the menu is a drawer: close it after choosing a screen.
  useEffect(() => {
    if (window.matchMedia && !window.matchMedia('(min-width: 960px)').matches) setOpen(false);
  }, [pathname]);

  return (
    <div className={open ? 'app app--menu-open' : 'app'}>
      <Sidebar open={open} />
      <div className="main">
        <Topbar sidebarOpen={open} onToggleSidebar={() => setOpen(!open)} />
        <main className="content" id="content">
          <Outlet />
        </main>
        <footer className="footer">
          <span>2026 © Mozaic ERP. All Rights Reserved</span>
          <span>Mozaic ERP</span>
        </footer>
      </div>
      <ToastHost />
      {calculatorOpen && <CalculatorWidget />}
    </div>
  );
}
