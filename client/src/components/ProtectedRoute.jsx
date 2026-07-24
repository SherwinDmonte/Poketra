import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingScreen from './LoadingScreen';
import SessionRecovery from './SessionRecovery';

export default function ProtectedRoute({ children }) {
  const { user, loading, logout, retrySession, sessionError } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingScreen label="Verifying trainer credentials" />;
  }

  if (sessionError) {
    return (
      <SessionRecovery
        message={sessionError}
        onRetry={retrySession}
        onSignOut={logout}
      />
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
