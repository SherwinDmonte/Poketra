import { MotionConfig } from 'framer-motion';
import useUI from '../hooks/useUI';

export default function MotionPreferences({ children }) {
  const { effectsEnabled } = useUI();

  return (
    <MotionConfig reducedMotion={effectsEnabled ? 'user' : 'always'}>
      <div className={effectsEnabled ? '' : 'effects-off'}>{children}</div>
    </MotionConfig>
  );
}
