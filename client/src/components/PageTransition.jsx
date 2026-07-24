import { motion } from 'framer-motion';
import useUI from '../hooks/useUI';

export default function PageTransition({ children, className = '' }) {
  const { effectsEnabled } = useUI();

  if (!effectsEnabled) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

