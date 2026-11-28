import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { MapPin, Menu, X, LayoutDashboard, LogOut } from 'lucide-react';
import { useAirAware } from '../context/AirAwareContext';
import { WORKSPACE_NAV_ITEMS } from './Sidebar';
import { buildInitialMapLocation, MapLocationPickerModal } from './MapLocationPickerModal';
import { ProfileSettingsModal } from './ProfileSettingsModal';
import { SignOutConfirmModal } from './SignOutConfirmModal';
import type { LocationSelection } from '../types';

interface NavbarProps {
  /** On authenticated workspace routes, desktop navigation lives in Sidebar; Navbar only renders mobile header. */
  mobileOnly?: boolean;
}

export function Navbar({ mobileOnly = false }: NavbarProps) {
  const { user, envData, location, selectLocation, logout } = useAirAware();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isAuthPage = pathname === '/login' || pathname === '/register';

  const locationDisplay = envData?.location?.name || location?.label || 'Set Location';
  const initialMapLocation = buildInitialMapLocation(location, envData);

  const handleConfirmMapLocation = (loc: LocationSelection) => {
    setMapOpen(false);
    void selectLocation(loc);
  };

  const handleLogout = async () => {
    setSignOutConfirmOpen(false);
    setMobileMenuOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <header
      className={`relative z-40 border-b border-gray-200 bg-white ${
        mobileOnly ? 'md:hidden' : ''
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <Link
          to={user && !isAuthPage ? '/dashboard' : '/'}
          className="flex items-center gap-2 text-base font-bold tracking-tight text-gray-900 shrink-0"
          aria-label="Elair Home"
        >
          <img
            src="/elair-logo.png"
            alt="Elair"
            className="h-10 w-auto object-contain sm:h-11"
          />
        </Link>

        {/* Right utility controls (public/landing view on desktop) */}
        {!mobileOnly && (
          <div className="hidden md:flex items-center gap-2.5">
            {user && !isAuthPage ? (
              <>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  <span>Open Dashboard</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setSignOutConfirmOpen(true)}
                  aria-label="Sign out"
                  title="Sign out"
                  className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-full border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-900 hover:bg-gray-50 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center rounded-full border border-emerald-800 bg-emerald-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-900 hover:border-emerald-900 transition-colors"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        )}

        {/* Mobile header actions */}
        <div className="flex items-center gap-2 md:hidden">
          {user && !isAuthPage ? (
            <>
              <button
                type="button"
                onClick={() => setMapOpen(true)}
                title="Pick location on map"
                className="inline-flex items-center gap-1 rounded-full border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                <MapPin className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                <span className="max-w-[95px] truncate">{locationDisplay}</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-expanded={mobileMenuOpen}
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                className="inline-flex items-center justify-center rounded-full border border-gray-200 p-2 text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-medium text-gray-900 hover:bg-gray-50 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center rounded-full border border-emerald-800 bg-emerald-800 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-900 transition-colors"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile slide-down menu */}
      {user && !isAuthPage && mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation menu"
          className="border-t border-gray-200 bg-white px-4 py-3 md:hidden"
        >
          <div className="grid grid-cols-2 gap-2">
            {WORKSPACE_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `rounded-full px-3.5 py-2 text-sm font-medium ${
                    isActive ? 'bg-emerald-50 text-emerald-800 font-semibold' : 'text-gray-700 hover:bg-gray-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setProfileModalOpen(true);
              }}
              className="rounded-full px-3.5 py-2 text-left text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Profile Settings
            </button>
            <Link
              to="/settings"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-full px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Settings &amp; Privacy
            </Link>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setSignOutConfirmOpen(true);
              }}
              className="col-span-2 rounded-full border border-gray-200 px-3.5 py-2 text-left text-sm font-medium text-red-700 hover:bg-red-50 cursor-pointer"
            >
              Sign Out ({user.email})
            </button>
          </div>
        </nav>
      )}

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
    </header>
  );
}
