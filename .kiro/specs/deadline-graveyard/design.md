# Design Document

## Overview

Deadline Graveyard is a client-side React + Vite + TypeScript application styled with Tailwind CSS and animated with Framer Motion. Students create tasks; each active task renders as an animated ghost whose visual intensity (scale, color, animation speed) is driven by an "anger" value computed from time remaining until the deadline. Overdue tasks become poltergeists that shake the screen. Completing a task ("lay to rest") creates a tombstone in the Graveyard view. The app persists all state to localStorage, runs with no backend, and offers a hidden Time Travel demo mode that fast-forwards an internal Virtual Clock up to 7 days.

The design is organized around three principles:

1. **Pure-function-first time math.** All anger computation, state classification, and streak/most-haunted-course derivation are pure functions of explicit timestamps, independent of React, the DOM, and `Date.now()`. This makes the core logic directly property-testable with fast-check.
2. **Injectable Virtual Clock.** A single clock abstraction supplies "now" to every computation. Time Travel mode and the periodic recompute tick are features of the clock layer, not of each consumer.
3. **Serializable single state tree.** One `AppState` object (tasks, tombstones, completion timestamps) is the single source of truth, persisted to localStorage on every change and validated on load, so reload round-trips and corrupt-data recovery are uniform.

Requirements 13–18 extend the app with calendar import, opt-in alerts and sound, offline installability, onboarding, and undo. They follow the same principles: the ICS parser/serializer, import preview filtering, alert transition detection, notification gating, and undo are pure functions or pure reducers. Browser APIs (`Notification`, Web Audio, `FileReader`, service workers) sit behind thin adapters that are example-tested. User preferences live in a separate settings document so the `AppState` schema and its round-trip property stay unchanged.

## Architecture

### High-Level Architecture

The app is a single-page React application with three views (Haunted House, Graveyard, Stats) plus shared overlays (add-task form, banish confirmation). No router library is needed; a lightweight view-switching state (or hash-based switch if deep links are desired later) selects the active view. No external state management library is used; state lives in a top-level provider composed of React hooks.

```mermaid
flowchart TD
    subgraph UI
        App[AppShell]
        HH[HauntedHouseView]
        GV[GraveyardView]
        SV[StatsView]
        TT[TimeTravelPanel]
        AF[AddTaskForm]
        BC[BanishConfirmDialog]
    end
    subgraph State
        ASP[AppStateProvider]
        CH[useVirtualClock / useNow]
        SEL[selectors: anger, state, stats]
    end
    subgraph Domain
        AE[anger.ts computeAnger]
        AS[angerState.ts classifyState]
        ST[stats.ts streak, mostHauntedCourse]
        SR[serialize.ts]
    end
    subgraph Persistence
        LS[localStorage adapter]
    end
    App --> HH & GV & SV
    App --> AF & BC & TT
    ASP --> LS
    CH --> ASP
    ASP --> SEL
    SEL --> AE & AS & ST
    ASP --> SR --> LS
```

### Component Tree

- `AppShell`
  - `Header` (view tabs, ghost count)
  - `HauntedHouseView`
    - `GhostList` → `Ghost` (one per active task; Framer Motion animated)
    - `EmptyState` (spooky message + "Summon your first ghost" CTA opening `AddTaskForm`)
    - `PoltergeistShake` (wrapper applying screen shake when any poltergeist exists and motion is allowed)
  - `GraveyardView`
    - `TombstoneList` → `Tombstone` (title, course, completion date)
  - `StatsView`
    - `LaidToRestCount`, `StreakCard`, `MostHauntedCourseCard`
  - `AddTaskForm` (title, course, deadline date + time; validation errors)
  - `BanishConfirmDialog`
  - `TimeTravelPanel` (hidden by default; revealed by toggle button or keyboard shortcut)
  - `ToastHost` (validation and confirmation feedback)

### State Management

State is managed by a custom `AppStateProvider` using `useReducer`:

- **Actions**: `ADD_TASK`, `LAY_TO_REST`, `BANISH`, `HYDRATE`, `SET_TIME_OFFSET` (time offset is intentionally *not* persisted; it resets to 0 on reload per Requirement 12.6).
- Every reducer action that mutates persisted data triggers a `useEffect` that serializes state to localStorage (Requirement 8.1).
- Derived data (anger, anger state, poltergeist status, stats) is computed on render via memoized selectors, never stored, so it always reflects the current Virtual Clock.

### Virtual Clock

`useVirtualClock` provides:

- `now(): number` — real current time plus offset (ms since epoch)
- `offset: number` (0 .. 7 days in ms)
- `setOffset(ms)` — slider-driven, clamped to [0, 7 days]
- a re-render tick at least every 30 seconds (default 5s for smoother animation), implemented with `setInterval`; also fires immediately when the Time Travel slider moves
- `resetOnReload`: offset is component state only (or sessionStorage-free), so it is 0 after reload

`useNow(intervalMs)` is a thin hook built on the clock for components that need reactive current time. Tests inject a `FixedClock` or scripted `MockClock` implementing the same `now()` interface, so anger logic is testable without timers.

All comparisons — anger, classification, poltergeist detection, form validation of "deadline earlier than current time" — go through `now()`. Real `Date.now()` is called only inside the clock.

### Rendering & Recompute Flow

```mermaid
sequenceDiagram
    participant R as Render
    participant C as useVirtualClock
    participant S as Selectors
    participant D as Domain fns
    C->>R: tick → now() updated
    R->>S: derive(task, now())
    S->>D: computeAnger(created, deadline, now)
    S->>D: classifyState(remainingMs)
    S->>D: isPoltergeist(deadline, now)
    S-->>R: GhostProps {anger, state, poltergeist}
    R->>R: Framer Motion animate scale/color/speed
```

### Extended Architecture (Requirements 13–17)

New modules and where they plug in:

```mermaid
flowchart TD
    subgraph UI2[New UI]
        IMP[ImportDialog]
        SET[SettingsMenu: alerts + sound toggles]
        OB[OnboardingOverlay]
        UT[UndoToast]
    end
    subgraph Pure[Pure logic]
        PARSE[import/icsParse]
        SER[import/icsSerialize]
        PREV[import/importPreview: filter + dedupe]
        TRK[alerts/alertTracker]
        PLAN[alerts/notificationPlan: gating]
        REC[sound/recipes]
        SESS[state/sessionReducer: undo]
        SSER[settings/serializeSettings]
    end
    subgraph Adapters[Browser adapters]
        NOT[alerts/notifier: Notification API]
        SND[sound/soundEngine: Web Audio]
        PWA[pwa/register: service worker]
        SLS[settings localStorage]
    end
    IMP --> PARSE --> PREV
    IMP -->|IMPORT_TASKS| SESS
    TRK --> PLAN --> NOT
    TRK --> PLAN --> SND
    REC --> SND
    SET --> SSER --> SLS
    OB --> SSER
    UT --> SESS
```

Data flow for the three runtime pipelines:

```mermaid
sequenceDiagram
    participant U as User
    participant D as ImportDialog
    participant P as icsParse
    participant V as importPreview
    participant S as sessionReducer
    U->>D: choose .ics file
    D->>D: FileReader.readAsText (no network)
    D->>P: parseIcs(text)
    P-->>D: CalendarEvent[]
    D->>V: buildImportPreview(events, tasks, clock.now())
    V-->>D: PreviewItem[] (future, unique)
    U->>D: toggle checkboxes, Confirm
    D->>S: IMPORT_TASKS(tasks built with createdAt = clock.now())
```

```mermaid
sequenceDiagram
    participant C as Real clock tick
    participant T as alertTracker
    participant G as notificationPlan
    participant N as Notification / Web Audio
    C->>T: observe(tracker, tasks, realNow)
    T-->>G: AlertEvent[] (furious | poltergeist), next tracker
    G->>G: gate on settings, permission, support
    G-->>N: notify(title, course) / play(recipe)
```

```mermaid
stateDiagram-v2
    [*] --> NoUndo
    NoUndo --> Pending: LAY_TO_REST / BANISH (undoId)
    Pending --> NoUndo: UNDO (restore) / DISMISS_UNDO (6s timer)
    Pending --> Pending: second LAY_TO_REST / BANISH (replaces entry)
```

New component tree additions under `AppShell`: `Header` gains `SettingsMenu` and an "Import from calendar (.ics)" button; `ImportDialog`; `OnboardingOverlay`; `UndoToast` (rendered inside the existing `ToastHost`).

Proposed file layout:

| Path | Purpose |
|---|---|
| `src/import/types.ts`, `icsParse.ts`, `icsSerialize.ts`, `importPreview.ts`, `index.ts` | ICS domain (pure) |
| `src/alerts/alertTracker.ts`, `notificationPlan.ts`, `notifier.ts` | Transition detection, gating, Notification adapter |
| `src/sound/recipes.ts`, `soundEngine.ts` | Pure sound recipes, Web Audio adapter |
| `src/settings/settings.ts`, `SettingsProvider.tsx` | Preferences model, (de)serialization, provider |
| `src/state/sessionReducer.ts` | Undo-aware wrapper around `appStateReducer` |
| `src/pwa/register.ts` | Service worker registration |
| `public/manifest.webmanifest`, `public/icons/ghost.svg`, `icon-192.png`, `icon-512.png` | PWA assets |
| `src/components/ImportDialog.tsx`, `OnboardingOverlay.tsx`, `UndoToast.tsx`, `SettingsMenu.tsx` | New UI |

## Components and Interfaces

### Domain Functions (pure, no React, no I/O)

```typescript
// src/domain/anger.ts
/** clamp(1 - (deadline - now) / (deadline - created), 0, 1); returns 1 when deadline <= created */
export function computeAnger(created: number, deadline: number, now: number): number;

// src/domain/angerState.ts
export type AngerState = 'calm' | 'restless' | 'angry' | 'furious';

/** remainingMs = deadline - now (Virtual Clock based). Boundaries: >3d calm; (1d,3d] restless; (3h,24h] angry; <=3h furious; negative → poltergeist (handled separately). */
export function classifyState(remainingMs: number): AngerState;

// src/domain/task.ts
export function isPoltergeist(task: Task, now: number): boolean;
export function validateTaskInput(input: TaskInput, now: number): Result<Task, ValidationError>;

// src/domain/stats.ts
/** longest run of consecutive days (by calendar date, local time) ending today or yesterday with ≥1 completion; 0 if none */
export function computeStreak(completions: Array<{ completedAt: number }>, now: number): number;
export function computeLaidToRestCount(tombstones: Tombstone[]): number;
/** course with greatest active ghost + poltergeist count; null if no active tasks */
export function mostHauntedCourse(activeTasks: Task[], now: number): string | null;
```

Streak rule (precise): group completion timestamps into local calendar dates. Let `today` be the local date of `now`. If any completion falls on `today`, the streak is the length of the consecutive-day run ending today; otherwise, if any completion falls on `yesterday`, the run ending yesterday; otherwise 0. (This means a streak survives the night and only breaks after a full missed day, and never counts a "future" day.)

`classifyState` boundary table (remaining time r, ms):

| Range | State |
|---|---|
| r > 72h | calm |
| 24h < r ≤ 72h | restless |
| 3h < r ≤ 24h | angry |
| 0 ≤ r ≤ 3h | furious |
| r < 0 | (poltergeist; ghost no longer classified) |

The classification is total: every remaining value maps to exactly one state; overlap resolution (furious > angry > restless > calm) is realized by evaluating from most-urgent down.

### React Interfaces

```typescript
// src/state/AppStateProvider.tsx
interface AppState {
  tasks: Task[];        // active (not laid to rest, not banished)
  tombstones: Tombstone[];
}
type Action = ADD_TASK | LAY_TO_REST | BANISH | HYDRATE;

// src/clock/useVirtualClock.ts
interface VirtualClock {
  now(): number;             // real time + offset
  offset: number;            // 0..7*24*3600*1000
  setOffset(ms: number): void;
  tickMs: number;            // default 5000, max 30000 (Req 2.7)
}

// Ghost visual mapping, pure and testable
// src/visual/ghostStyle.ts
export interface GhostStyle {
  scale: number;            // 1.0 .. 1.6 lerp on anger
  color: string;            // pale (#e8e8f0) → green (#7bd88f) → red (#e05252)
  animationSpeed: number;   // 1.0 .. 3.0 multiplier on anger
}
export function ghostStyleFor(anger: number, state: AngerState): GhostStyle;
```

Color interpolation: anger 0–0.5 interpolates pale→green, 0.5–1 green→red, in OKLCH/RGB space via a small lerp helper. All ghost-body and text color pairs used on the app's dark background are chosen to meet WCAG AA contrast (Req 9.1); text is never rendered in the interpolated ghost color — text uses fixed high-contrast tokens.

### Ghost Component Behavior

- `Ghost` receives `GhostProps { title, course, anger, state, poltergeist, onLayToRest, onBanish }` plus layout slot.
- Framer Motion: `animate` scale/`filter: hue-rotate`/transition duration driven by `ghostStyleFor`. Poltergeists use a dedicated shake keyframes animation on the ghost and a subtle `<motion.div>` shake on the house container.
- `prefers-reduced-motion`: a `useReducedMotion()` hook (Framer Motion built-in) gates all shake/float animations; poltergeists then get a static red pulsing border/badge ("OVERDUE") as the non-motion cue (Req 5.3), and lay-to-rest skips the fade-out (Req 6.5).

### Flows

**Lay to rest**: `Ghost` control → dispatch `LAY_TO_REST(taskId, completedAt: clock.now())` → reducer removes task, appends `Tombstone { id, title, course, completedAt }` → ghost unmounts (fade-out unless reduced motion) → stats re-derive automatically. If the task was a poltergeist, its ghost unmounting removes it from the shake condition.

**Banish**: `Ghost` banish control → `BanishConfirmDialog` ("Banish this ghost forever? No tombstone will be left.") → Confirm dispatches `BANISH(taskId)` (task removed, no tombstone); Cancel closes dialog with no state change (Req 6.8).

**Add task**: `AddTaskForm` validates title non-empty (after trim) and deadline > `now()` using the Virtual Clock; on success dispatches `ADD_TASK` with `createdAt: clock.now()`; on failure shows inline error and preserves entered values.

**Time travel**: keyboard shortcut (default `Shift+T`) or small toggle reveals `TimeTravelPanel`; slider (0–7 days) calls `setOffset`, which triggers an immediate recompute of all derived values (Req 12.3). Offset resets on reload because it is never serialized (Req 12.6). Deadline validation in the add-task form also uses the Virtual Clock so ghosts summoned during time travel behave consistently (Req 12.5).

### Calendar Import (Requirement 13)

```typescript
// src/import/types.ts
export interface CalendarEvent {
  title: string;      // trimmed, non-empty
  deadline: number;   // ms epoch (UTC instant)
  course: string;     // trimmed, non-empty; "Imported" when no CATEGORIES/LOCATION
}
export interface ParseResult { events: CalendarEvent[]; skipped: number }

// src/import/icsParse.ts
/** Total function: never throws for any string input (Req 13.14, 13.15). */
export function parseIcs(text: string): ParseResult;

// src/import/icsSerialize.ts
export function serializeIcs(events: CalendarEvent[]): string;

// src/import/importPreview.ts
export interface PreviewItem { event: CalendarEvent; checked: boolean }
export const eventKey = (e: { title: string; course: string; deadline: number }) => JSON.stringify([e.title, e.course, e.deadline]);
/** Drops events with deadline < now, events matching an active task, and later repeats within the list. Order-preserving. */
export function filterImportable(events: CalendarEvent[], activeTasks: Task[], now: number): CalendarEvent[];
export function buildImportPreview(events: CalendarEvent[], activeTasks: Task[], now: number): PreviewItem[]; // all checked: true
export function tasksFromPreview(items: PreviewItem[], now: number, newId: () => string): Task[]; // checked only, createdAt = now
```

**Parser algorithm** (hand-written, no dependency; RFC 5545 subset):

1. Normalize `\r\n`/`\r` to `\n`, then unfold: a line starting with a space or tab continues the previous line.
2. Scan lines; collect each `BEGIN:VEVENT … END:VEVENT` block. An unterminated block at end of input is discarded. Nested or stray `BEGIN`/`END` lines are ignored.
3. For each property line, split `NAME;PARAMS:VALUE` at the first unquoted `:`. Names compare case-insensitively.
4. Field mapping: `SUMMARY` → title (trimmed, TEXT-unescaped: `\n`, `\,`, `\;`, `\\`). Deadline = `DTSTART`, else `DUE` (Req 13.4). Course = first element of `CATEGORIES` split on unescaped commas (13.5), else `LOCATION` (13.6), else `"Imported"` (13.7). Blank values count as absent.
5. Date values: `YYYYMMDDTHHMMSSZ` is UTC; `YYYYMMDDTHHMMSS` (floating, or with a `TZID` parameter) is interpreted in the local time zone, because the app ships no time-zone database; `VALUE=DATE` (`YYYYMMDD`) means 23:59:00 local time that day, so an all-day deadline stays open through the day. Out-of-range or malformed values skip the event and increment `skipped`.
6. Events missing a title or a valid deadline are skipped. The whole function is additionally wrapped in `try/catch` returning the events collected so far (Req 13.14), so unforeseen input cannot propagate an exception.

**Serializer**: emits `BEGIN:VCALENDAR`, `VERSION:2.0`, `PRODID:-//Deadline Graveyard//EN`, then per event `BEGIN:VEVENT`, `UID:<index>-<deadline>@deadline-graveyard`, `DTSTAMP` and `DTSTART` as UTC (`YYYYMMDDTHHMMSSZ`), `SUMMARY`, and `CATEGORIES` (always written, so a course of `Imported` also round-trips). TEXT values are escaped, lines are folded at 75 octets with CRLF + space, and lines end with CRLF. Deadlines have one-second resolution, so valid events for the round-trip property are those with whole-second deadlines in years 1970–9999, and titles/courses that are trimmed, non-empty, and free of control characters.

**Dedupe semantics**: two events are the same when `eventKey` (title, course, deadline) is equal. `filterImportable` keeps the first occurrence in file order, so it is idempotent: filtering its own output against the same tasks and `now` returns the same list. After the previews' tasks are added to the state, a second import of the same file produces an empty preview.

**`ImportDialog`** (Tailwind only, `surface` panel, `text`/`text-muted` copy, `accent-purple` primary button and focus ring):

- Trigger: header button labelled "Import from calendar (.ics)".
- A visually hidden `<input type="file" accept=".ics,text/calendar">` is activated by the button. The file is read with `File.text()` in the browser; no network call is made (Req 13.2, 8.5). Files over 2 MB are rejected with an inline message before reading.
- Preview: heading "Haunted calendar" (Creepster, ≥24px), a list with one labelled checkbox per event (title, course, formatted deadline), all checked by default (13.10). Primary button "Summon N ghosts" is disabled when none are checked; secondary "Cancel" closes with no state change (13.12).
- Empty preview, including a file with only past or duplicate events, shows "No upcoming events were found in this file." (13.13). Unreadable or non-ICS text produces the same message because the parser returns an empty list (13.14).
- Confirm dispatches `IMPORT_TASKS` with tasks built by `tasksFromPreview(items, clock.now(), newId)`; the existing persistence effect saves them (13.11). Reading `now` from the Virtual Clock means imported tasks and the past-deadline filter agree with Time Travel (13.8, 12.5).
- Dialog uses `role="dialog"`, `aria-modal`, the same focus trap as the onboarding overlay, and closes on Escape.

### Ghost Alerts (Requirement 14)

```typescript
// src/alerts/alertTracker.ts
export type AlertKind = 'furious' | 'poltergeist';
export interface AlertEvent { taskId: string; title: string; course: string; kind: AlertKind }
/** Last observed phase per task. Not persisted. */
export type TrackerState = Readonly<Record<string, AngerState | 'poltergeist'>>;
export const emptyTracker: TrackerState = {};

/**
 * Pure. Computes each task's phase at `now` (poltergeist if deadline < now,
 * else classifyState). Emits an event only when a task seen in the previous
 * observation changes phase into 'furious' or 'poltergeist'. Tasks absent from
 * `tasks` are dropped from the next tracker (laid to rest or banished, Req 14.8).
 * The first observation of a task records a baseline and emits nothing.
 */
export function observeAlerts(prev: TrackerState, tasks: Task[], now: number): { next: TrackerState; events: AlertEvent[] };

// src/alerts/notificationPlan.ts
export interface AlertContext {
  supported: boolean;                       // 'Notification' in window
  permission: 'default' | 'granted' | 'denied';
  alertsEnabled: boolean;                   // persisted setting
}
export function shouldNotify(ctx: AlertContext): boolean;   // supported && granted && alertsEnabled
export function planNotifications(events: AlertEvent[], ctx: AlertContext): NotificationSpec[]; // { title: "<task title> is furious" | "<task title> is haunting you", body: course, tag: `${taskId}:${kind}` }

// src/alerts/notifier.ts (adapter)
export function requestPermission(): Promise<NotificationPermission>;   // only called from the control's click handler
export function show(spec: NotificationSpec): void;                     // new Notification(title, { body, tag })
```

Design decisions:

- **Once per transition (14.3–14.5).** A tick that observes the same phase emits nothing, so repeated 5-second ticks never re-notify. The Notification `tag` (`taskId:kind`) is a second line of defense: the browser replaces a notification with the same tag instead of stacking duplicates.
- **Baseline on first observation.** After a reload, tasks already furious or overdue do not re-alert, and undoing a lay-to-rest (the task reappears) does not alert either.
- **No alerts from Time Travel (14.9).** The alert tracker is driven by the real clock (`RealClock.now()`), never the Virtual Clock, so slider movement cannot generate transitions. The `useAlerts` hook subscribes to the same tick as `useNow`, but reads real time.
- **Permission flow (14.1, 14.2, 14.6, 14.7).** `SettingsMenu` shows an "Enable ghost alerts" button while alerts are not enabled and the API exists. Clicking it calls `requestPermission()`; on `granted` it stores `alertsEnabled: true`. On `denied` it shows "Alerts are blocked. Allow notifications for this site in your browser settings." and sends nothing. Without `Notification` support the control is not rendered. Permission is never requested on load.
- **Persistence (14.10).** `alertsEnabled` is saved in the settings document. If the browser permission is later revoked, `shouldNotify` is false because it also checks the live permission.

### Spooky Sounds (Requirement 15)

```typescript
// src/sound/recipes.ts (pure data)
export type SoundKind = 'furious' | 'poltergeist' | 'laidToRest';
export interface Tone { type: OscillatorType; freqStart: number; freqEnd: number; startMs: number; durationMs: number; gain: number }
export interface SoundRecipe { tones: Tone[]; totalMs: number }  // totalMs <= 2000, gain in (0, 0.3]
export function recipeFor(kind: SoundKind): SoundRecipe;

// src/sound/soundEngine.ts (adapter)
export function isSoundSupported(): boolean;                // 'AudioContext' or 'webkitAudioContext'
export function unlock(): void;                             // create or resume the shared AudioContext
export function play(kind: SoundKind): void;                // schedules the recipe's oscillators + gain envelopes
```

- **Synthesis only (15.2).** Each recipe is a list of oscillator tones with a gain envelope (furious: short descending wobble; poltergeist: low rising growl plus tremolo; laid to rest: soft descending two-note chime). No audio files are bundled or fetched.
- **Toggle (15.1, 15.3, 15.9).** `SettingsMenu` renders a switch labelled "Spooky sounds" (a real `<button role="switch" aria-checked>` with visible text). Default is off. `play` is never called when the setting is off.
- **Triggers (15.4, 15.5).** Furious and poltergeist sounds use the same `observeAlerts` pure function, run against the Virtual Clock so Time Travel demos are audible when the user has opted in. The laid-to-rest sound is played by the dispatcher wrapper right after a successful `LAY_TO_REST` dispatch.
- **Autoplay policy (15.7).** `unlock()` is invoked inside the toggle's click handler when switching on, creating or resuming the `AudioContext` within the user gesture.
- **Reduced motion (15.6).** The default is off regardless of device settings. When `prefers-reduced-motion` is signaled and the user has never made an explicit choice, the toggle renders off. Only an explicit user action sets it on. No code path enables sound automatically.
- **Unsupported (15.8).** The toggle is hidden when `isSoundSupported()` is false; all `play` calls become no-ops.

### Settings Persistence

```typescript
// src/settings/settings.ts
export interface Settings { version: 1; alertsEnabled: boolean; soundEnabled: boolean; onboardingCompleted: boolean }
export const defaultSettings: Settings = { version: 1, alertsEnabled: false, soundEnabled: false, onboardingCompleted: false };
export function serializeSettings(s: Settings): string;
export function deserializeSettings(raw: string | null): Settings;  // never throws; defaults on any corruption; coerces nothing, validates booleans
// localStorage key: 'deadline-graveyard.settings.v1'
```

Settings are stored under their own key so the `AppState` format and its property tests are unaffected, and so a corrupt task payload does not reset preferences (or the reverse). `SettingsProvider` loads once on mount and writes on every change inside try/catch (quota failure keeps in-memory settings). Satisfies Req 14.10, 15.9, 17.4.

### PWA and Offline Support (Requirement 16)

Files and configuration:

- `public/manifest.webmanifest`:

```json
{
  "name": "Deadline Graveyard",
  "short_name": "Graveyard",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "background_color": "#0b0a12",
  "theme_color": "#0b0a12",
  "icons": [
    { "src": "/icons/ghost.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any" },
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

- `public/icons/ghost.svg` is a friendly ghost drawn inline on a `#0b0a12` rounded square, using `ghost-pale` for the body and the calm smile face from the design system. The 192 and 512 PNGs are rasterized once from the SVG by a small dev script (`scripts/generate-icons.mjs`) and committed, so the build has no image tooling dependency.
- `index.html` adds `<link rel="manifest" href="/manifest.webmanifest">`, `<meta name="theme-color" content="#0b0a12">`, and `<link rel="icon" type="image/svg+xml" href="/icons/ghost.svg">`.
- **Service worker via `vite-plugin-pwa`** (Workbox `generateSW`, `manifest: false` because the manifest is hand-authored in `public/`, `injectRegister: false`, `registerType: 'autoUpdate'`). Alternatives considered: a hand-written `sw.js` needs a custom build step to learn hashed asset names, and Vite hashes bundles on every build. The plugin generates the precache list from the build output, which is more reliable for Req 16.4.
  - `globPatterns: ['**/*.{html,js,css,svg,png,webmanifest,woff2}']` precaches the shell, scripts, styles, and icons (16.4).
  - `navigateFallback: '/index.html'` serves the shell offline (16.5).
  - `cleanupOutdatedCaches: true` with `skipWaiting` and `clientsClaim` replaces the previous cache on activation of a new version (16.6).
  - `runtimeCaching` has one entry, `StaleWhileRevalidate` for `https://fonts.googleapis.com/*` and `https://fonts.gstatic.com/*`, so fonts load offline after the first visit. Workbox routes only handle matching requests, and the SW has no handler for other origins, so it makes no requests to any origin except the app and the font host (16.8).
- **Registration** (`src/pwa/register.ts`): `registerServiceWorker()` runs after `load` only when `import.meta.env.PROD`, `'serviceWorker' in navigator`, and `window.isSecureContext` (localhost counts as secure). Otherwise it returns without error, so unsupported browsers run without offline support (16.3, 16.7). Registration failures are caught and logged with `console.warn`.
- The app is client-only (8.5), so every feature except font loading works offline.

### Onboarding Overlay (Requirement 17.1–17.7)

```typescript
// src/components/OnboardingOverlay.tsx
interface OnboardingStep { id: 'ghosts' | 'anger' | 'layToRest'; title: string; body: string; ghostState: AngerState }
export const ONBOARDING_STEPS: readonly [OnboardingStep, OnboardingStep, OnboardingStep];
// src/components/onboardingModel.ts (pure)
export type OnboardingAction = 'next' | 'skip';
export function advance(step: 0 | 1 | 2, action: OnboardingAction): { step: 0 | 1 | 2; done: boolean };
```

- Shown when the settings document has `onboardingCompleted === false`. `done: true` (Skip, Escape, or Next on step 3) sets `onboardingCompleted: true` in settings (17.4, 17.5).
- Steps in order (17.2): "Meet your ghosts" (calm ghost), "Watch them simmer" (angry ghost), "Lay them to rest" (calm ghost with a tombstone). Illustrations reuse the existing `GhostSvg` component; no emoji or icon libraries. Titles use Creepster at ≥24px; body copy is Inter in `text`/`text-muted` on `surface`. Primary "Next" (last step: "Start haunting") uses `accent-purple`; "Skip" is a text button.
- Accessibility (17.6): `role="dialog"`, `aria-modal="true"`, `aria-labelledby` the step title. A `useFocusTrap(ref, active)` hook records `document.activeElement` on open, moves focus to the primary button, wraps Tab/Shift+Tab inside the dialog, and restores focus on close. The same hook serves `ImportDialog`. Escape closes the overlay.
- Reduced motion (17.7): `useReducedMotion()` replaces the slide/fade step transition with an instant swap and disables the ghost's idle bob.

### Undo (Requirement 17.8–17.14)

Undo is implemented in the reducer layer so it is pure and property-testable, and the 6-second timer is only a dispatcher concern.

```typescript
// src/state/appStateReducer.ts (additions)
export type AppAction =
  | { type: 'ADD_TASK'; task: Task }
  | { type: 'ADD_DEMO_TASKS'; tasks: Task[] }
  | { type: 'IMPORT_TASKS'; tasks: Task[] }                                  // new, Req 13.11
  | { type: 'LAY_TO_REST'; id: string; completedAt: number; undoId?: string } // undoId new
  | { type: 'BANISH'; id: string; undoId?: string }                           // undoId new
  | { type: 'HYDRATE'; state: AppState };

// src/state/sessionReducer.ts
export interface UndoEntry {
  id: string;                // undoId from the dispatcher
  kind: 'layToRest' | 'banish';
  task: Task;                // the removed task, verbatim
  index: number;             // position in state.tasks before removal
}
export interface SessionState { app: AppState; undo: UndoEntry | null }   // only `app` is persisted
export type SessionAction = AppAction | { type: 'UNDO'; entryId: string } | { type: 'DISMISS_UNDO'; entryId: string };
export function sessionReducer(s: SessionState, a: SessionAction): SessionState;
```

`appStateReducer` keeps its current behavior for existing actions; `IMPORT_TASKS` appends tasks like `ADD_DEMO_TASKS`. `sessionReducer` delegates every `AppAction` to `appStateReducer`, and:

- For `LAY_TO_REST` or `BANISH` with an `undoId` that removes an existing task, it records `UndoEntry { id: undoId, kind, task, index }` from the pre-action state, replacing any earlier entry (17.12). The earlier action becomes final because its entry no longer exists.
- `UNDO` with a matching `entryId` re-inserts `task` at `min(index, tasks.length)`, removes the tombstone whose `id === task.id` (for lay-to-rest, which also removes the completion timestamp since it is stored on the tombstone), and clears `undo`. A non-matching or absent entry is a no-op (17.10).
- `DISMISS_UNDO` with a matching `entryId` sets `undo` to `null`, keeping the action final (17.11).
- `HYDRATE` and `IMPORT_TASKS` and `ADD_TASK` leave `undo` untouched.

The provider persists `session.app` after every change, including the restored state after `UNDO` (17.10). `undo` is never serialized, so a reload makes pending actions final.

**Timer.** `AppStateProvider` wraps dispatch for lay-to-rest and banish: it generates `undoId`, dispatches, then starts `setTimeout(() => dispatch({ type: 'DISMISS_UNDO', entryId }), UNDO_WINDOW_MS)` with `UNDO_WINDOW_MS = 6000`. It clears the previous timer when a new action replaces the entry, and on unmount. The timer uses real time (not the Virtual Clock), because the 6 seconds is a human interaction window.

**`UndoToast`** is rendered in `ToastHost` while `session.undo !== null`: a `surface` panel with `role="status"` and `aria-live="polite"` (17.13), text "Ghost laid to rest." or "Ghost banished." plus an "Undo" button with an `accent-purple` focus ring, reachable by Tab after the triggering control. The toast element is keyed by `entry.id` so a replacement re-announces. Under reduced motion it appears and disappears without animation.

### Settings Menu and Header Changes

`SettingsMenu` is a small disclosure button ("Settings") in `Header` containing the "Enable ghost alerts" button (or an enabled status line), the "Spooky sounds" switch, and the "Import from calendar (.ics)" action may sit beside it on wider screens. On viewports narrower than 768px the menu wraps below the tabs, so nothing requires horizontal scrolling (Req 9.2). Every control has visible text or `aria-label` (9.3) and is keyboard operable (9.5).

## Data Models

```typescript
// src/domain/types.ts
export interface Task {
  id: string;              // uuid
  title: string;            // trimmed, non-empty
  course: string;           // free text; may be empty? — no: required, non-empty
  createdAt: number;        // ms epoch, Virtual Clock time at creation
  deadline: number;         // ms epoch
}

export interface Tombstone {
  id: string;              // same as source task id
  title: string;
  course: string;
  completedAt: number;      // ms epoch
}

export interface AppState {
  version: 1;
  tasks: Task[];
  tombstones: Tombstone[];
}

// localStorage key: 'deadline-graveyard.v1'
// Stored shape: JSON.stringify(AppState)
```

Design decisions:

- **Ghost and Poltergeist are derived, not stored.** A ghost is the rendering of an active task; poltergeist status is `deadline < now()`. This prevents state divergence between persistence and derivation.
- **Versioned schema.** `version` field enables future migrations. On load, if version is missing/unknown, state is treated as corrupt (Req 8.4).
- **Corrupt-data recovery**: `deserialize(raw: string | null): AppState` validates the parsed shape (arrays, field types, finite numbers, non-empty strings). On any parse or validation failure it returns the empty initial state and the app continues operating; the next save overwrites the corrupt payload.

```typescript
// src/persistence/serialize.ts
export function serialize(state: AppState): string;
export function deserialize(raw: string | null): AppState;  // never throws; returns initial state on corruption
```

Serialization uses plain `JSON.stringify` of `AppState` — all fields are JSON-native (numbers, strings), so the round-trip is exact (Req 8.3, 11.3).

### Models Added for Requirements 13–17

| Model | Persisted | Location | Notes |
|---|---|---|---|
| `CalendarEvent`, `ParseResult`, `PreviewItem` | No | `src/import/types.ts` | Transient; confirmed events become ordinary `Task`s |
| `Settings` | Yes, key `deadline-graveyard.settings.v1` | `src/settings/settings.ts` | `alertsEnabled`, `soundEnabled`, `onboardingCompleted`; defaults all `false` |
| `TrackerState`, `AlertEvent` | No | `src/alerts/alertTracker.ts` | In-memory last-seen phase per task id |
| `SoundRecipe`, `Tone` | No (static data) | `src/sound/recipes.ts` | Each recipe `totalMs <= 2000` |
| `UndoEntry`, `SessionState` | No | `src/state/sessionReducer.ts` | `SessionState.app` is the existing `AppState`, saved unchanged |

`AppState` (version 1) is unchanged, so previously saved data loads without migration. Imported tasks are regular `Task` records (`id` = new uuid, `createdAt` = Virtual Clock now at confirmation, `deadline` and `course` from the event), which keeps Anger, classification, stats, and serialization behavior identical for imported and hand-created ghosts.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

This feature is suitable for property-based testing: the anger engine, state classification, serialization, reducer transitions, and stats derivations are pure functions with large input spaces. The properties below consolidate the prework analysis (redundant criteria such as 2.1/2.4, 8.3/11.3, and 3.1–3.5 have been merged; UI rendering, animation wiring, and configuration are covered by example/component tests instead).

### Property 1: Anger bounds and formula conformance

*For any* timestamps `created`, `deadline`, `now`: `computeAnger(created, deadline, now)` returns a value in [0, 1]; when `now <= created` and `deadline > created` it returns 0; when `now >= deadline` it returns 1; when `deadline <= created` it returns 1; and when `created < now < deadline` it equals `1 - (deadline - now) / (deadline - created)`.

**Validates: Requirements 2.1, 2.2, 2.4, 2.5, 2.6, 11.1**

### Property 2: Anger monotonicity

*For any* task and any two clock readings `now1 <= now2`, `computeAnger(created, deadline, now2) >= computeAnger(created, deadline, now1)`.

**Validates: Requirements 2.3, 11.2**

### Property 3: State classification totality and boundary correctness

*For any* remaining time `r` (a real number of milliseconds), `classifyState(r)` returns exactly one of `calm`, `restless`, `angry`, `furious`, and the returned state matches the boundary table (`r > 72h → calm`, `24h < r ≤ 72h → restless`, `3h < r ≤ 24h → angry`, `0 ≤ r ≤ 3h → furious`); and *for any* task and now, the task is a poltergeist if and only if `deadline - now < 0`.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 5.1**

### Property 4: Serialization round-trip

*For any* valid `AppState`, `deserialize(serialize(state))` equals `state` (deep equality), and after save-then-load the app's derived ghosts and tombstones are identical to the originals.

**Validates: Requirements 8.2, 8.3, 11.3**

### Property 5: Corrupt input discarded safely

*For any* string that does not parse as a valid serialized `AppState` (including null, malformed JSON, wrong schema, wrong version), `deserialize` returns the initial empty state and never throws.

**Validates: Requirements 8.4**

### Property 6: Lay-to-rest transition

*For any* state containing an active task, applying `LAY_TO_REST(taskId, completedAt)` removes that task from `tasks`, appends a tombstone with the same title, course, and `completedAt`, leaves all other tasks and tombstones unchanged, and the laid-to-rest task contributes no ghost or poltergeist behavior afterward.

**Validates: Requirements 6.1, 6.3, 6.4**

### Property 7: Banish transition

*For any* state containing an active task, applying `BANISH(taskId)` removes that task, leaves the tombstone list and all other tasks unchanged, and creates no new tombstone; applying no action (cancel) leaves the state unchanged.

**Validates: Requirements 6.7, 6.8**

### Property 8: Streak model equivalence

*For any* set of completion timestamps and current time, `computeStreak` equals the reference implementation: the length of the maximal run of consecutive local calendar days ending on today's or yesterday's date, each containing at least one completion.

**Validates: Requirements 7.2, 7.5**

### Property 9: Most haunted course correctness

*For any* set of active tasks, `mostHauntedCourse` returns a course whose active-task count is maximal (and null if there are no active tasks); the returned course is itself the course of some active task.

**Validates: Requirements 7.3, 7.4**

### Property 10: Ghost visual parameters monotone and bounded

*For any* anger values `a1 <= a2` in [0, 1], the derived ghost scale and animation speed satisfy `scale(a1) <= scale(a2)`, `speed(a1) <= speed(a2)`, and both stay within their documented ranges (scale 1.0–1.6, speed 1.0–3.0).

**Validates: Requirements 4.2, 4.4**

### Property 11: Task input validation

*For any* input where the title is empty or whitespace-only, validation fails; *for any* input where the deadline is not after `now`, validation fails; *for any* input with a non-whitespace title and deadline after `now`, validation succeeds.

**Validates: Requirements 1.2, 1.3**

### Property 12: ICS parser never throws

*For any* input string (including empty, binary-like, truncated, or malformed ICS text), `parseIcs(text)` returns a `ParseResult` and never throws.

**Validates: Requirements 13.14, 13.15**

### Property 13: ICS round-trip

*For any* list of valid `CalendarEvent`s (trimmed non-empty titles and courses free of control characters, whole-second deadlines), `parseIcs(serializeIcs(events)).events` is deep-equal to `events`.

**Validates: Requirements 13.16, 13.17**

### Property 14: Import filtering excludes past and duplicate events

*For any* list of `CalendarEvent`s, any set of active tasks, and any `now`, every event in `filterImportable(events, activeTasks, now)` has `deadline >= now`, matches no active task's (title, course, deadline), and is the first occurrence of its (title, course, deadline) key within the input list.

**Validates: Requirements 13.8, 13.9**

### Property 15: Import filtering is idempotent

*For any* list of `CalendarEvent`s, active tasks, and `now`, filtering twice produces the same result as filtering once: `filterImportable(filterImportable(events, activeTasks, now), activeTasks, now)` equals `filterImportable(events, activeTasks, now)`.

**Validates: Requirements 13.9**

### Property 16: Alert fires exactly once per transition

*For any* sequence of task-phase observations (a task's classification/poltergeist status over a series of `now` values), `observeAlerts` emits an `AlertEvent` for a given task and kind at most once per contiguous run in that phase, and emits no event on the first observation of a task (no false alert on load) or when the phase is unchanged from the previous observation.

**Validates: Requirements 14.3, 14.4, 14.5, 14.8**

### Property 17: Notifications respect gating

*For any* list of `AlertEvent`s and any `AlertContext`, `planNotifications` returns an empty list whenever `supported` is false, `permission` is not `'granted'`, or `alertsEnabled` is false, and otherwise returns exactly one `NotificationSpec` per input event, tagged with that event's task id and kind.

**Validates: Requirements 14.2, 14.3, 14.4, 14.6, 14.7**

### Property 18: Lay-to-rest / banish undo round-trip

*For any* `AppState` containing an active task and any `undoId`, applying `LAY_TO_REST` (or `BANISH`) through the session reducer and then `UNDO` with the same `undoId` produces a state deep-equal to the original, except that task order within `tasks` may place the restored task at the end rather than its original index when the original index is no longer valid.

**Validates: Requirements 17.10, 17.14**

### Property 19: Settings round-trip and corruption safety

*For any* valid `Settings` value, `deserializeSettings(serializeSettings(s))` equals `s`; *for any* string that is not a valid serialized `Settings` (null, malformed JSON, non-boolean fields), `deserializeSettings` returns `defaultSettings` and never throws.

**Validates: Requirements 14.10, 15.9**

## Error Handling

- **Form validation** (Req 1.2, 1.3): `validateTaskInput` returns typed errors (`EMPTY_TITLE`, `DEADLINE_IN_PAST`); the form renders an inline message and does not dispatch.
- **Corrupt localStorage** (Req 8.4): `deserialize` catch-all returns empty state; app continues; a subtle toast informs the user data was reset.
- **Clock edge cases**: `computeAnger` when `deadline === created` (or `deadline < created`, possible via time travel past a task created "now") returns 1 without division (Req 2.2). Negative remaining time clamps to 1 (Req 2.6).
- **Storage quota/full**: wrap `localStorage.setItem` in try/catch; on failure show a toast and keep in-memory state (app remains usable for the session).
- **Accessibility fallbacks**: reduced-motion path is a first-class branch, not an afterthought — the poltergeist badge and direct transition (Req 5.3, 6.5) are implemented alongside the animated versions.
- **Unreadable or oversized ICS file**: `File.text()` rejection or a >2 MB file shows an inline dialog error and leaves the dialog open; `parseIcs` itself never throws, so a successfully read but malformed file degrades to an empty preview with the "no upcoming events" message rather than an error (Req 13.13, 13.14).
- **Notification permission denied or revoked mid-session**: `shouldNotify` re-evaluates `Notification.permission` on every planning pass, so a revoked permission silently stops future notifications without a crash; the denied message is shown once when the user's own request is denied (Req 14.6).
- **Web Audio unsupported or blocked by autoplay policy**: `isSoundSupported()` hides the toggle; if `unlock()` throws (rare, e.g. restrictive browser policy) it is caught and the toggle reverts to off with no sound played (Req 15.8).
- **Service worker registration failure**: caught and logged via `console.warn`; the app continues to function online (Req 16.7).
- **Undo race**: if `UNDO` or `DISMISS_UNDO` arrives for an `entryId` that no longer matches `session.undo` (already dismissed, replaced, or timer fired concurrently with a click), the reducer treats it as a no-op rather than throwing or corrupting state.

## Testing Strategy

**Stack**: Vitest + fast-check (property-based) + React Testing Library (component/integration tests). Vitest's jsdom environment simulates localStorage for persistence tests.

**Property-based tests** (each configured with `numRuns: 100` minimum, tagged `Feature: deadline-graveyard, Property N: <text>`; counterexamples surfaced by fast-check's default output, satisfying Req 11.4):

1. `computeAnger` bounds: for all generated `created ≤ now ≤ deadline+slack` timestamps (and arbitrary orderings), result ∈ [0, 1] (Req 2.4, 11.1). Includes `deadline == created` (Req 2.2) and past-deadline cases (Req 2.6).
2. Monotonicity: for all tasks and monotonic clock advances, anger never decreases (Req 2.3, 11.2).
3. Serialization round-trip: `deserialize(serialize(s)) === s` for all generated valid `AppState` values (Req 8.3, 11.3).
4. Classification totality: for all remaining-time values, `classifyState` returns exactly one of the four states; boundary values (72h, 24h, 3h, 0) map to the correct state per the table (Req 3.1–3.5).
5. Streak correctness against a simple model: for all generated completion-date sets, `computeStreak` matches a reference day-run implementation.
6. ICS parser never-throw: for all generated strings — including random bytes coerced to text, truncated `VEVENT` blocks, and valid-looking-but-wrong property names — `parseIcs` returns normally (Req 13.14, 13.15, 18.2).
7. ICS round-trip: for all generated valid `CalendarEvent[]`, `parseIcs(serializeIcs(events)).events` deep-equals `events` (Req 13.17, 18.2).
8. Import filtering: for all generated event lists, active-task lists, and `now`, every surviving event satisfies the future + unique-key invariant, and filtering is idempotent (Req 13.8, 13.9, 18.1).
9. Alert transition detection: for all generated phase sequences, `observeAlerts` emits at most one event per contiguous phase run and none on the first observation (Req 14.5, 18.1).
10. Notification gating: for all generated `AlertEvent[]` and `AlertContext`, `planNotifications` honors the support/permission/setting gate and tags each spec correctly (Req 14.6, 14.7, 18.1).
11. Undo round-trip: for all generated `AppState` with at least one active task, lay-to-rest-then-undo and banish-then-undo restore a state deep-equal to the original (Req 17.14, 18.2).
12. Settings round-trip and corruption safety: for all generated valid `Settings`, and for all generated non-`Settings` strings, round-trip holds and corruption falls back to defaults without throwing (Req 14.10, 15.9, 18.1).

All property tests above are configured for at least 100 runs and tagged `Feature: deadline-graveyard, Property N: <text>` per the design properties, satisfying Req 18.1, 18.3; failures surface fast-check's counterexample (Req 18.4, 11.4); the full suite is expected to pass with no skipped property test (Req 18.5).

**Example-based unit tests** (pure functions):

- `computeAnger` anchor cases: full time remaining → 0 (Req 2.5), deadline passed → 1, deadline===created → 1.
- `classifyState` at each boundary.
- `validateTaskInput`: empty/whitespace title, past deadline, valid input.
- `deserialize`: null, malformed JSON, wrong version, valid state.
- `mostHauntedCourse`: ties, empty active set → null.
- `ghostStyleFor`: endpoints and midpoints within documented ranges.
- `parseIcs` field mapping: `SUMMARY`/`DTSTART`/`DUE` precedence, `CATEGORIES`/`LOCATION`/`"Imported"` precedence (13.5–13.7), folded lines, `VALUE=DATE` all-day handling, TEXT unescaping.
- `serializeIcs`: line folding at 75 octets, TEXT escaping, CRLF line endings.
- `sessionReducer`: a second lay-to-rest/banish while a toast is pending replaces the entry and finalizes the earlier one (17.12); undo with a stale or missing `entryId` is a no-op.
- `recipeFor`: each recipe's `totalMs <= 2000` and tones stay within the `AudioContext` valid frequency/gain ranges.
- `deserializeSettings`: null, malformed JSON, non-boolean field, valid settings.

**Component/integration tests** (React Testing Library):

- Add-task form: valid submission adds a ghost to the house; invalid submissions show errors and don't change state (Req 1.1–1.3).
- Empty state renders message + CTA when no active ghosts (Req 4.6); CTA opens the form.
- Lay-to-rest: ghost removed, tombstone added with title/course/date (Req 6.1–6.3); stats count increments (Req 7.1).
- Banish: confirmation dialog flow — cancel keeps task, confirm deletes with no tombstone (Req 6.6–6.8).
- Poltergeist: with a mocked past-now clock, ghost renders poltergeist visual; with `matchMedia('(prefers-reduced-motion: reduce)')` mocked true, shake animation is not applied and the badge is (Req 5.1–5.3).
- Persistence: after state change, localStorage contains serialized state; on remount with stored state, ghosts/tombstones restore (Req 8.1–8.2); corrupt payload → app boots with empty state (Req 8.4).
- Time travel: injecting a `MockClock`, moving the slider drives a task through calm→restless→angry→furious→poltergeist (Req 12.3); offset 0 uses real time (Req 12.4).
- Accessibility: icon-only buttons expose accessible labels; all controls reachable and operable via keyboard (Req 9.3, 9.5); text/background pairs meet contrast (verified via a contrast-ratio unit check on the token palette, Req 9.1).
- Import flow: selecting a file renders the preview with all boxes checked (13.10); unchecking one and confirming creates only the checked tasks; Cancel creates none (13.12); an all-duplicate or all-past file shows the "no upcoming events" message (13.13); a mocked oversized/unreadable file shows the inline error without crashing.
- Alerts: with `Notification` mocked and granted, a task crossing into furious or poltergeist (via a scripted `MockClock`) triggers exactly one mocked `Notification` call with the task's title and course (14.3, 14.4); with permission denied, no call is made and the explanatory message renders (14.6); without `Notification` on `window`, the enable control is absent (14.7); laying a task to rest removes it from future observation (14.8).
- Sound: with Web Audio mocked, turning the toggle on inside a simulated click calls `unlock()` synchronously in that handler (15.7); with the toggle off, crossing into furious plays nothing; with it on, exactly one `play('furious')` (or `'poltergeist'`, `'laidToRest'`) call occurs per transition/action.
- Onboarding: first run (no settings in storage) shows the overlay on step 1; Next advances through all three steps in order (17.2, 17.3); Skip and Escape both close it and persist `onboardingCompleted: true` (17.4, 17.5); focus starts on the primary button and is trapped and restored (17.6); on a second mount with `onboardingCompleted: true` the overlay does not render.
- Undo: laying a task to rest shows the toast with an `aria-live="polite"` region (17.13); activating Undo within the window restores the ghost and removes the tombstone (17.10); letting the mocked 6-second timer elapse finalizes the action and dismisses the toast (17.11); a second lay-to-rest while a toast is visible replaces it and finalizes the first (17.12).
- PWA: manifest fetch (or static import in tests) contains the required name, icons, start URL, standalone display, and theme color (16.1, 16.2); `registerServiceWorker()` is a no-op when `isSecureContext` is false or in a non-production build, and calls `navigator.serviceWorker.register` otherwise (16.3, 16.7) — verified with a stubbed `navigator.serviceWorker`.

**What is deliberately not property-tested**: rendering, animation, and DOM wiring (covered by example/component tests), localStorage and IndexedDB-adjacent browser APIs (adapters are example-tested, the schema round-trips are property-tested), the Notification and Web Audio adapters themselves (mocked in component tests; the pure planning/recipe logic in front of them is property-tested), and the service worker/Workbox configuration (covered by manifest/registration example tests, not by generated inputs, per the IaC-like guidance for build configuration).

**Build/CI**: `vitest --run` for single-execution test runs; `tsc --noEmit` type check; `vite build` produces the static bundle. Vite scaffolding is added to the repo without touching LICENSE or README.md (Req 10.4). `vite-plugin-pwa` is added as the one new build-time dependency for Requirement 16; no ICS, notification, or Web Audio library is added since those are hand-written pure modules plus thin native-API adapters.
