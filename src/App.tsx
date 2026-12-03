import { MotionConfig } from 'framer-motion';
import { AppStateProvider } from './state';
import { AppShell } from './components';

/**
 * Root component: wires the state tree (with the Virtual Clock inside
 * the provider) into the AppShell layout.
 */
export default function App() {
  return (
    // reducedMotion="user": transform/layout animations that are not
    // individually gated are disabled when the OS asks for reduced motion.
    <MotionConfig reducedMotion="user">
      <AppStateProvider>
        <AppShell />
      </AppStateProvider>
    </MotionConfig>
  );
}
