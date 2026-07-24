import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingScreen from './LoadingScreen';
import SessionRecovery from './SessionRecovery';

export default function GuestRoute({ children }) {
  const { user, loading, logout, retrySession, sessionError } = useAuth();

  if (loading) {
    return <LoadingScreen label="Checking trainer session" />;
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

  if (user) {
    return <Navigate to={user.starterChosen ? '/dashboard' : '/choose-starter'} replace />;
  }

  return children;
}
