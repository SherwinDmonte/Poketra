import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function StarterGate({ children, mode = 'chosen' }) {
  const { user } = useAuth();

  if (mode === 'unchosen' && user.starterChosen) {
    return <Navigate to="/dashboard" replace />;
  }

  if (mode === 'chosen' && !user.starterChosen) {
    return <Navigate to="/choose-starter" replace />;
  }

  return children;
}
