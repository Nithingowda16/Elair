import { NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, CalendarCheck, GitCompare, CloudSun, MessageSquare } from 'lucide-react';
import { useAirAware } from '../context/AirAwareContext';

const MOBILE_TABS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/daily-plan', label: 'Plan', icon: CalendarCheck },
  { to: '/impact', label: 'Impact', icon: GitCompare },
  { to: '/forecast', label: 'Forecast', icon: CloudSun },
  { to: '/assistant', label: 'Ask AI', icon: MessageSquare },
];

export function MobileBottomNav() {
  const { user } = useAirAware();
  const { pathname } = useLocation();
  if (!user || pathname === '/login' || pathname === '/register') return null;

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white md:hidden"
    >
      <div className="grid grid-cols-5">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium ${
                  isActive ? 'text-emerald-700' : 'text-gray-500 hover:text-gray-900'
                }`
              }
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
