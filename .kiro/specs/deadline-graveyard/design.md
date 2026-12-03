# Design Document

## Overview

Deadline Graveyard is a client-side React + Vite + TypeScript application styled with Tailwind CSS and animated with Framer Motion. Students create tasks; each active task renders as an animated ghost whose visual intensity (scale, color, animation speed) is driven by an "anger" value computed from time remaining until the deadline. Overdue tasks become poltergeists that shake the screen. Completing a task ("lay to rest") creates a tombstone in the Graveyard view. The app persists all state to localStorage, runs with no backend, and offers a hidden Time Travel demo mode that fast-forwards an internal Virtual Clock up to 7 days.

The design is organized around three principles:

1. **Pure-function-first time math.** All anger computation, state classification, and streak/most-haunted-course derivation are pure functions of explicit timestamps, independent of React, the DOM, and `Date.now()`. This makes the core logic directly property-testable with fast-check.
2. **Injectable Virtual Clock.** A single clock abstraction supplies "now" to every computation. Time Travel mode and the periodic recompute tick are features of the clock layer, not of each consumer.
3. **Serializable single state tree.** One `AppState` object (tasks, tombstones, completion timestamps) is the single source of truth, persisted to localStorage on every change and validated on load, so reload round-trips and corrupt-data recovery are uniform.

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

## Error Handling

- **Form validation** (Req 1.2, 1.3): `validateTaskInput` returns typed errors (`EMPTY_TITLE`, `DEADLINE_IN_PAST`); the form renders an inline message and does not dispatch.
- **Corrupt localStorage** (Req 8.4): `deserialize` catch-all returns empty state; app continues; a subtle toast informs the user data was reset.
- **Clock edge cases**: `computeAnger` when `deadline === created` (or `deadline < created`, possible via time travel past a task created "now") returns 1 without division (Req 2.2). Negative remaining time clamps to 1 (Req 2.6).
- **Storage quota/full**: wrap `localStorage.setItem` in try/catch; on failure show a toast and keep in-memory state (app remains usable for the session).
- **Accessibility fallbacks**: reduced-motion path is a first-class branch, not an afterthought — the poltergeist badge and direct transition (Req 5.3, 6.5) are implemented alongside the animated versions.

## Testing Strategy

**Stack**: Vitest + fast-check (property-based) + React Testing Library (component/integration tests). Vitest's jsdom environment simulates localStorage for persistence tests.

**Property-based tests** (each configured with `numRuns: 100` minimum, tagged `Feature: deadline-graveyard, Property N: <text>`; counterexamples surfaced by fast-check's default output, satisfying Req 11.4):

1. `computeAnger` bounds: for all generated `created ≤ now ≤ deadline+slack` timestamps (and arbitrary orderings), result ∈ [0, 1] (Req 2.4, 11.1). Includes `deadline == created` (Req 2.2) and past-deadline cases (Req 2.6).
2. Monotonicity: for all tasks and monotonic clock advances, anger never decreases (Req 2.3, 11.2).
3. Serialization round-trip: `deserialize(serialize(s)) === s` for all generated valid `AppState` values (Req 8.3, 11.3).
4. Classification totality: for all remaining-time values, `classifyState` returns exactly one of the four states; boundary values (72h, 24h, 3h, 0) map to the correct state per the table (Req 3.1–3.5).
5. Streak correctness against a simple model: for all generated completion-date sets, `computeStreak` matches a reference day-run implementation.

**Example-based unit tests** (pure functions):

- `computeAnger` anchor cases: full time remaining → 0 (Req 2.5), deadline passed → 1, deadline===created → 1.
- `classifyState` at each boundary.
- `validateTaskInput`: empty/whitespace title, past deadline, valid input.
- `deserialize`: null, malformed JSON, wrong version, valid state.
- `mostHauntedCourse`: ties, empty active set → null.
- `ghostStyleFor`: endpoints and midpoints within documented ranges.

**Component/integration tests** (React Testing Library):

- Add-task form: valid submission adds a ghost to the house; invalid submissions show errors and don't change state (Req 1.1–1.3).
- Empty state renders message + CTA when no active ghosts (Req 4.6); CTA opens the form.
- Lay-to-rest: ghost removed, tombstone added with title/course/date (Req 6.1–6.3); stats count increments (Req 7.1).
- Banish: confirmation dialog flow — cancel keeps task, confirm deletes with no tombstone (Req 6.6–6.8).
- Poltergeist: with a mocked past-now clock, ghost renders poltergeist visual; with `matchMedia('(prefers-reduced-motion: reduce)')` mocked true, shake animation is not applied and the badge is (Req 5.1–5.3).
- Persistence: after state change, localStorage contains serialized state; on remount with stored state, ghosts/tombstones restore (Req 8.1–8.2); corrupt payload → app boots with empty state (Req 8.4).
- Time travel: injecting a `MockClock`, moving the slider drives a task through calm→restless→angry→furious→poltergeist (Req 12.3); offset 0 uses real time (Req 12.4).
- Accessibility: icon-only buttons expose accessible labels; all controls reachable and operable via keyboard (Req 9.3, 9.5); text/background pairs meet contrast (verified via a contrast-ratio unit check on the token palette, Req 9.1).

**What is deliberately not property-tested**: rendering, animation, and DOM wiring (covered by example/component tests), and localStorage itself (an external browser API; our adapter is example-tested, the schema round-trip is property-tested).

**Build/CI**: `vitest --run` for single-execution test runs; `tsc --noEmit` type check; `vite build` produces the static bundle. Vite scaffolding is added to the repo without touching LICENSE or README.md (Req 10.4).
