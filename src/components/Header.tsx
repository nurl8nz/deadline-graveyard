import { useCallback, useRef, type KeyboardEvent } from 'react';
import type { ViewId } from './AppShell';

export interface HeaderTab {
  id: ViewId;
  label: string;
}

export interface HeaderProps {
  tabs: ReadonlyArray<HeaderTab>;
  activeView: ViewId;
  onViewChange(view: ViewId): void;
  /** Count of active ghosts (ghosts + poltergeists). */
  ghostCount: number;
  /** Shared id prefix so tab ids match the shell's panel ids. */
  idPrefix: string;
}

/**
 * App header: view tabs (tablist/tab semantics with arrow-key navigation,
 * Requirement 9.5) and the live ghost count.
 */
export function Header({ tabs, activeView, onViewChange, ghostCount, idPrefix }: HeaderProps) {
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const focusTab = useCallback(
    (index: number) => {
      const tab = tabs[index];
      if (tab) {
        tabRefs.current[tab.id]?.focus();
      }
    },
    [tabs],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent, index: number) => {
      let next: number | null = null;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      if (next === null) return;
      event.preventDefault();
      focusTab(next);
      onViewChange(tabs[next].id);
    },
    [tabs, focusTab, onViewChange],
  );

  return (
    <header className="w-full bg-dg-surface/90 border-b border-dg-border backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-dg-text">
          Deadline Graveyard
        </h1>

        <div className="flex items-center gap-4">
          <nav aria-label="Views">
            <div role="tablist" aria-label="App views" className="flex flex-wrap gap-1">
              {tabs.map((tab, index) => {
                const selected = tab.id === activeView;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[tab.id] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`${idPrefix}-tab-${tab.id}`}
                    aria-selected={selected}
                    aria-controls={`${idPrefix}-panel-${tab.id}`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => onViewChange(tab.id)}
                    onKeyDown={(e) => handleKeyDown(e, index)}
                    className={
                      'rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-dg-accent ' +
                      (selected
                        ? 'bg-dg-accent/20 text-dg-accent underline decoration-dg-accent decoration-2 underline-offset-4'
                        : 'text-dg-muted hover:text-dg-text hover:bg-dg-surface')
                    }
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </nav>

          <span
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-dg-border bg-dg-bg px-3 py-1 text-sm text-dg-text"
            aria-label={`${ghostCount} active ${ghostCount === 1 ? 'ghost' : 'ghosts'}`}
          >
            <span aria-hidden="true">👻</span>
            <span>
              {ghostCount} <span className="sr-only sm:not-sr-only">ghosts</span>
            </span>
          </span>
        </div>
      </div>
    </header>
  );
}
