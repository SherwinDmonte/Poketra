import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppErrorBoundary from './components/AppErrorBoundary';
import GuestRoute from './components/GuestRoute';
import LoadingScreen from './components/LoadingScreen';
import MotionPreferences from './components/MotionPreferences';
import ProtectedRoute from './components/ProtectedRoute';
import StarterGate from './components/StarterGate';
import ToastViewport from './components/ToastViewport';
import AuthProvider from './context/AuthProvider';
import { UIProvider } from './context/UIContext';
import AppLayout from './layouts/AppLayout';

const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const StarterSelect = lazy(() => import('./pages/StarterSelect'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Collection = lazy(() => import('./pages/Collection'));
const PokemonDetail = lazy(() => import('./pages/PokemonDetail'));
const Inventory = lazy(() => import('./pages/Inventory'));
const Shop = lazy(() => import('./pages/Shop'));
const Explore = lazy(() => import('./pages/Explore'));
const Battle = lazy(() => import('./pages/Battle'));
const Quests = lazy(() => import('./pages/Quests'));
const MarketplacePage = lazy(() => import('./pages/MarketplacePage'));
const Leaderboard = lazy(() => import('./pages/Leaderboard'));
const Profile = lazy(() => import('./pages/Profile'));
const Settings = lazy(() => import('./pages/Settings'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <AppErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <UIProvider>
            <MotionPreferences>
              <Suspense fallback={<LoadingScreen />}>
                <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route
                  path="/login"
                  element={
                    <GuestRoute>
                      <Login />
                    </GuestRoute>
                  }
                />
                <Route
                  path="/register"
                  element={
                    <GuestRoute>
                      <Register />
                    </GuestRoute>
                  }
                />

                <Route
                  path="/choose-starter"
                  element={
                    <ProtectedRoute>
                      <StarterGate mode="unchosen">
                        <StarterSelect />
                      </StarterGate>
                    </ProtectedRoute>
                  }
                />

                <Route
                  element={
                    <ProtectedRoute>
                      <StarterGate>
                        <AppLayout />
                      </StarterGate>
                    </ProtectedRoute>
                  }
                >
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/collection" element={<Collection />} />
                  <Route path="/pokemon/:id" element={<PokemonDetail />} />
                  <Route path="/inventory" element={<Inventory />} />
                  <Route path="/shop" element={<Shop />} />
                  <Route path="/explore" element={<Explore />} />
                  <Route path="/battle" element={<Battle />} />
                  <Route path="/quests" element={<Quests />} />
                  <Route path="/marketplace" element={<MarketplacePage />} />
                  <Route path="/leaderboard" element={<Leaderboard />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/settings" element={<Settings />} />
                </Route>

                <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
              <ToastViewport />
            </MotionPreferences>
          </UIProvider>
        </AuthProvider>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}
