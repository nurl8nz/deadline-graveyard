import { useId, useState, type ReactNode } from 'react';
import { useGhosts } from '../state';
import { Header, type HeaderTab } from './Header';
import { HauntedHouseView } from './views/HauntedHouseView';
import { GraveyardView } from './views/GraveyardView';
import { StatsView } from './views/StatsView';

/** The three top-level views. No router — plain state switching. */
export type ViewId = 'house' | 'graveyard' | 'stats';

export const VIEW_TABS: ReadonlyArray<HeaderTab & { title: string }> = [
  { id: 'house', label: 'Haunted House', title: 'Haunted House' },
  { id: 'graveyard', label: 'Graveyard', title: 'Graveyard' },
  { id: 'stats', label: 'Stats', title: 'Stats' },
];

export interface AppShellProps {
  /** Initial view (default: the haunted house). */
  initialView?: ViewId;
}

/**
 * Top-level application shell: header (view tabs, ghost count), the
 * active view panel, and the shared dark, high-contrast layout
 * (Requirements 9.1, 9.2, 9.5).
 *
 * Overlays (add-task form, banish dialog) and the Time Travel panel are
 * wired in later tasks; this shell renders the three views as stubs for
 * now (tasks 11–13 fill them in).
 */
export function AppShell({ initialView = 'house' }: AppShellProps) {
  const [activeView, setActiveView] = useState<ViewId>(initialView);
  const ghosts = useGhosts();
  const baseId = useId();

  const views: Record<ViewId, ReactNode> = {
    house: <HauntedHouseView />,
    graveyard: <GraveyardView />,
    stats: <StatsView />,
  };

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col bg-dg-bg text-dg-text">
      <Header
        tabs={VIEW_TABS}
        activeView={activeView}
        onViewChange={setActiveView}
        ghostCount={ghosts.length}
        idPrefix={baseId}
      />

      <main className="flex w-full max-w-full flex-1 flex-col">
        {VIEW_TABS.map((tab) => {
          const active = tab.id === activeView;
          return (
            <section
              key={tab.id}
              role="tabpanel"
              id={`${baseId}-panel-${tab.id}`}
              aria-labelledby={`${baseId}-tab-${tab.id}`}
              hidden={!active}
              aria-label={tab.title}
              className="mx-auto w-full max-w-6xl px-4 py-6"
            >
              {active ? views[tab.id] : null}
            </section>
          );
        })}
      </main>

      <footer className="border-t border-dg-border px-4 py-3 text-center text-sm text-dg-muted">
        <p>Lay your deadlines to rest.</p>
      </footer>
    </div>
  );
}
