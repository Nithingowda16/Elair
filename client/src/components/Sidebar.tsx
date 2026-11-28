import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarCheck,
  GitCompare,
  CloudSun,
  MessageSquare,
  MapPin,
  User,
  Settings,
  LogOut,
} from 'lucide-react';
import { useAirAware } from '../context/AirAwareContext';
import { buildInitialMapLocation, MapLocationPickerModal } from './MapLocationPickerModal';
import { ProfileSettingsModal } from './ProfileSettingsModal';
import { SignOutConfirmModal } from './SignOutConfirmModal';
import type { LocationSelection } from '../types';

export const WORKSPACE_NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/daily-plan', label: 'Daily Plan', icon: CalendarCheck },
  { to: '/impact', label: 'Impact', icon: GitCompare },
  { to: '/forecast', label: 'Forecast', icon: CloudSun },
  { to: '/assistant', label: 'Ask AI', icon: MessageSquare },
];

export function Sidebar() {
  const { user, envData, location, selectLocation, logout } = useAirAware();
  const navigate = useNavigate();
  const [mapOpen, setMapOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);

  if (!user) return null;

  const locationDisplay = envData?.location?.name || location?.label || 'Set Location';
  const initialMapLocation = buildInitialMapLocation(location, envData);

  const handleConfirmMapLocation = (loc: LocationSelection) => {
    setMapOpen(false);
    void selectLocation(loc);
  };

  const handleLogout = async () => {
    setSignOutConfirmOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <aside
      aria-label="Workspace side navigation"
      className="hidden md:flex md:fixed md:inset-y-0 md:left-0 md:z-40 md:w-64 md:flex-col border-r border-gray-200 bg-white"
    >
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center border-b border-gray-100 px-5">
        <Link
          to="/dashboard"
          className="flex items-center gap-2 focus:outline-none"
          aria-label="Elair Dashboard"
        >
          <img
            src="/elair-logo.png"
            alt="Elair"
            className="h-10 w-auto object-contain"
          />
        </Link>
      </div>

      {/* Primary navigation links */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
          Workspace
        </p>
        {WORKSPACE_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition-colors ${isActive
                  ? 'bg-emerald-50 text-emerald-800 font-semibold'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? 'text-emerald-700' : 'text-gray-400'}`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Account & Location controls */}
      <div className="shrink-0 border-t border-gray-100 px-3 py-4 space-y-1">
        <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
          Account
        </p>

        <button
          type="button"
          onClick={() => setMapOpen(true)}
          title="Pick location on map"
          className="flex w-full items-center gap-3 rounded-full px-4 py-2 text-left text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 hover:text-gray-900 cursor-pointer"
        >
          <MapPin className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span className="truncate">{locationDisplay}</span>
        </button>

        <button
          type="button"
          onClick={() => setProfileModalOpen(true)}
          title="Profile settings"
          className={`flex w-full items-center gap-3 rounded-full px-4 py-2 text-left text-sm font-medium transition-colors cursor-pointer ${profileModalOpen
            ? 'bg-emerald-50 text-emerald-800 font-semibold'
            : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
            }`}
        >
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              className="h-5 w-5 shrink-0 rounded-full object-cover border border-gray-200"
            />
          ) : (
            <User
              className={`h-4 w-4 shrink-0 ${profileModalOpen ? 'text-emerald-700' : 'text-gray-400'}`}
              aria-hidden="true"
            />
          )}
          <span className="truncate">{user.name}</span>
        </button>

        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-full px-4 py-2 text-sm font-medium transition-colors ${isActive
              ? 'bg-emerald-50 text-emerald-800 font-semibold'
              : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Settings
                className={`h-4 w-4 shrink-0 ${isActive ? 'text-emerald-700' : 'text-gray-400'}`}
                aria-hidden="true"
              />
              <span>Settings &amp; Privacy</span>
            </>
          )}
        </NavLink>

        <button
          type="button"
          onClick={() => setSignOutConfirmOpen(true)}
          className="mt-1 flex w-full items-center gap-3 rounded-full px-4 py-2 text-left text-sm font-medium text-gray-600 transition-colors hover:bg-red-50 hover:text-red-700 cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </div>

      <MapLocationPickerModal
        isOpen={mapOpen}
        initialLocation={initialMapLocation}
        onClose={() => setMapOpen(false)}
        onConfirm={handleConfirmMapLocation}
      />

      <SignOutConfirmModal
        isOpen={signOutConfirmOpen}
        onStay={() => setSignOutConfirmOpen(false)}
        onConfirmSignOut={() => void handleLogout()}
      />

      <MapLocationPickerModal
        isOpen={mapOpen}
        initialLocation={initialMapLocation}
        onClose={() => setMapOpen(false)}
        onConfirm={handleConfirmMapLocation}
      />

      <SignOutConfirmModal
        isOpen={signOutConfirmOpen}
        onStay={() => setSignOutConfirmOpen(false)}
        onConfirmSignOut={() => void handleLogout()}
      />

      <ProfileSettingsModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      />
    </aside>
  );
}
