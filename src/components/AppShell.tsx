import { useId, useState, type ReactNode } from 'react';
import { useGhosts } from '../state';
import { useAlerts } from '../alerts/useAlerts';
import { AddTaskForm } from './AddTaskForm';
import { ImportDialog } from './ImportDialog';
import { TimeTravelPanel } from './TimeTravelPanel';
import { ToastHost } from './ToastHost';
import { GhostAnnouncer } from './GhostAnnouncer';
import { OnboardingOverlay } from './OnboardingOverlay';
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
 * Overlays (banish dialog) and the Time Travel panel are wired in later
 * tasks; the add-task form lives here (open/close state + FAB), views
 * are filled in by tasks 11–13.
 */
export function AppShell({ initialView = 'house' }: AppShellProps) {
  const [activeView, setActiveView] = useState<ViewId>(initialView);
  const [addFormOpen, setAddFormOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const ghosts = useGhosts();
  useAlerts();
  const baseId = useId();

  const views: Record<ViewId, ReactNode> = {
    house: <HauntedHouseView onSummon={() => setAddFormOpen(true)} />,
    graveyard: <GraveyardView />,
    stats: <StatsView />,
  };

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col bg-dg-bg text-dg-text">
      <a
        href={`#${baseId}-main`}
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-dg-surface focus:px-3 focus:py-2 focus:text-dg-text"
      >
        Skip to content
      </a>
      <Header
        tabs={VIEW_TABS}
        activeView={activeView}
        onViewChange={setActiveView}
        ghostCount={ghosts.length}
        idPrefix={baseId}
        onImportClick={() => setImportOpen(true)}
      />

      <main id={`${baseId}-main`} tabIndex={-1} className="flex w-full max-w-full flex-1 flex-col">
        {VIEW_TABS.map((tab) => {
          const active = tab.id === activeView;
          return (
            <section
              key={tab.id}
              role="tabpanel"
              id={`${baseId}-panel-${tab.id}`}
              aria-labelledby={`${baseId}-tab-${tab.id}`}
              hidden={!active}
              className="mx-auto w-full max-w-6xl px-4 py-6"
            >
              {active ? views[tab.id] : null}
            </section>
          );
        })}
      </main>

      {/* Right after <main> so the Undo button is reached early in tab order. */}
      <ToastHost />

      <button
        type="button"
        onClick={() => setAddFormOpen(true)}
        aria-haspopup="dialog"
        className="fixed bottom-4 right-4 z-40 min-h-11 rounded-full border border-dg-border bg-dg-surface px-5 py-3 sm:bottom-6 sm:right-6 text-sm font-semibold text-dg-accent shadow-xl transition-colors hover:bg-dg-accent/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent"
        data-testid="open-add-task-form"
      >
        Summon a ghost
      </button>

      <TimeTravelPanel />
      <GhostAnnouncer />
      <OnboardingOverlay />

      {addFormOpen && <AddTaskForm onClose={() => setAddFormOpen(false)} />}
      {importOpen && <ImportDialog onClose={() => setImportOpen(false)} />}

      <footer className="border-t border-dg-border px-4 py-3 pb-20 text-center text-sm text-dg-muted">
        <p>Lay your deadlines to rest. Sleep tight.</p>
      </footer>
    </div>
  );
}
