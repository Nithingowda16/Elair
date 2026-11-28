import { Link, useLocation } from 'react-router-dom';
import { useAirAware } from '../context/AirAwareContext';

export function Footer() {
  const { user } = useAirAware();
  const { pathname } = useLocation();
  const currentYear = new Date().getFullYear();

  if (pathname !== '/') {
    return null;
  }

  return (
    <footer className="border-t border-gray-200 bg-white mt-16 pb-20 md:pb-0">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          {/* Brand summary */}
          <div className="md:col-span-6 space-y-3">
            <Link to="/" aria-label="Elair Home" className="inline-block">
              <img
                src="/elair-logo.png"
                alt="Elair"
                className="h-10 w-auto object-contain"
              />
            </Link>
            <p className="max-w-sm text-sm text-gray-600 leading-relaxed">
              Understand your air. Change your routine. Breathe smarter.
            </p>
            <p className="max-w-md text-xs text-gray-500 leading-relaxed">
              Environmental guidance only — Elair does not provide medical advice, diagnosis, or
              guaranteed health protection.
            </p>
          </div>

          {/* Navigation columns */}
          <div className="grid grid-cols-2 gap-8 md:col-span-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-900">
                Platform
              </p>
              <ul className="mt-3 space-y-2 text-sm text-gray-600">
                <li>
                  <Link to="/dashboard" className="hover:text-gray-900">
                    Dashboard
                  </Link>
                </li>
                <li>
                  <Link to="/daily-plan" className="hover:text-gray-900">
                    Daily Plan
                  </Link>
                </li>
                <li>
                  <Link to="/impact" className="hover:text-gray-900">
                    Impact Simulator
                  </Link>
                </li>
                <li>
                  <Link to="/forecast" className="hover:text-gray-900">
                    3-Day Forecast
                  </Link>
                </li>
                <li>
                  <Link to="/assistant" className="hover:text-gray-900">
                    Ask Elair
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-900">
                Account
              </p>
              <ul className="mt-3 space-y-2 text-sm text-gray-600">
                {user ? (
                  <>
                    <li>
                      <Link to="/setup" className="hover:text-gray-900">
                        Location &amp; Profile
                      </Link>
                    </li>
                    <li>
                      <Link to="/settings" className="hover:text-gray-900">
                        Settings &amp; Privacy
                      </Link>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link to="/login" className="hover:text-gray-900">
                        Sign In
                      </Link>
                    </li>
                    <li>
                      <Link to="/register" className="hover:text-gray-900">
                        Create Account
                      </Link>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>
        </div>

        {/* Copyright & Rights bar */}
        <div className="mt-8 border-t border-gray-100 pt-6 text-xs text-gray-500">
          <p>&copy; {currentYear} Elair. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
