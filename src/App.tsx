import { AppStateProvider } from './state';
import { AppShell } from './components';

/**
 * Root component: wires the state tree (with the Virtual Clock inside
 * the provider) into the AppShell layout.
 */
export default function App() {
  return (
    <AppStateProvider>
      <AppShell />
    </AppStateProvider>
  );
}
