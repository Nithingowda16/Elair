import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AirAwareProvider, useAirAware } from './context/AirAwareContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Setup } from './pages/Setup';
import { Dashboard } from './pages/Dashboard';
import { DailyPlan } from './pages/DailyPlan';
import { Impact } from './pages/Impact';
import { Assistant } from './pages/Assistant';
import { Forecast } from './pages/Forecast';
import { Settings } from './pages/Settings';

const PUBLIC_PATHS = new Set(['/', '/login', '/register']);

function AppLayout() {
  const { user } = useAirAware();
  const { pathname } = useLocation();
  const isWorkspaceShell = Boolean(user) && !PUBLIC_PATHS.has(pathname);

  return (
    <div className="min-h-screen flex flex-col bg-white text-gray-900">
      {isWorkspaceShell && <Sidebar />}
      <Navbar mobileOnly={isWorkspaceShell} />
      <div className={`flex-1 flex flex-col ${isWorkspaceShell ? 'md:pl-64 pb-20 md:pb-6' : ''}`}>
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route
              path="/setup"
              element={
                <ProtectedRoute>
                  <Setup />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/daily-plan"
              element={
                <ProtectedRoute>
                  <DailyPlan />
                </ProtectedRoute>
              }
            />
            <Route
              path="/impact"
              element={
                <ProtectedRoute>
                  <Impact />
                </ProtectedRoute>
              }
            />
            <Route
              path="/assistant"
              element={
                <ProtectedRoute>
                  <Assistant />
                </ProtectedRoute>
              }
            />
            <Route
              path="/forecast"
              element={
                <ProtectedRoute>
                  <Forecast />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <Settings />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
      <MobileBottomNav />
    </div>
  );
}

export function App() {
  return (
    <AirAwareProvider>
      <BrowserRouter>
        <AppLayout />
      </BrowserRouter>
    </AirAwareProvider>
  );
}

export default App;
