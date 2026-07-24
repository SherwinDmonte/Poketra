import { useContext } from 'react';
import UIContextValue from '../context/UIContextValue';

export default function useUI() {
  const context = useContext(UIContextValue);
  if (!context) throw new Error('useUI must be used within UIProvider');
  return context;
}
