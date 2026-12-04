import { CalmProvider } from './motion/calm';
import { AppStateProvider } from './state';
import { AppShell } from './components';

/**
 * Root component: wires the state tree (with the Virtual Clock inside
 * the provider) into the AppShell layout.
 */
export default function App() {
  return (
    // CalmProvider wraps <MotionConfig reducedMotion="user" | "always">: transform
    // and layout animations that are not individually gated are disabled when
    // the OS asks for reduced motion or "Calm the haunting" is on.
    <CalmProvider>
      <AppStateProvider>
        <AppShell />
      </AppStateProvider>
    </CalmProvider>
  );
}
