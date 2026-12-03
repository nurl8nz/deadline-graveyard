# Implementation Plan: Deadline Graveyard

## Overview

Build the Deadline Graveyard app as a client-side React + Vite + TypeScript application with Tailwind CSS and Framer Motion. The plan follows the design's layered architecture: scaffold the project, implement the pure domain layer (anger engine, state classification, stats) with property-based tests, then the persistence layer, then the virtual clock, state provider, and finally the UI components (Haunted House, Graveyard, Stats, Time Travel) with component tests, ending with full build and test verification.

## Tasks

- [x] 1. Scaffold Vite + React + TypeScript project with Tailwind, Framer Motion, and test tooling
  - Initialize Vite React-TS project in the existing repo folder, preserving LICENSE and README.md
  - Install and configure Tailwind CSS, Framer Motion, Vitest (jsdom environment), fast-check, React Testing Library
  - Configure `tsc --noEmit` type-check script, `vitest --run` test script, and `vite build` script
  - Create source directory layout: `src/domain`, `src/state`, `src/clock`, `src/persistence`, `src/visual`, `src/components`, `src/test`
  - _Requirements: 10.1, 10.2, 10.3, 10.4_

- [x] 2. Implement pure domain types and anger engine
  - [x] 2.1 Create `src/domain/types.ts` with Task, Tombstone, AppState (versioned, `version: 1`), TaskInput, ValidationError types
    - Task: id (uuid), title (trimmed, non-empty), course (non-empty), createdAt, deadline (ms epoch)
    - _Requirements: 1.4, 1.5, 8.1_
  - [x] 2.2 Implement `computeAnger(created, deadline, now)` in `src/domain/anger.ts`
    - Formula: clamp(1 - (deadline - now) / (deadline - created), 0, 1); return 1 when deadline <= created (no division by zero); return 1 when now >= deadline; return 0 when now <= created
    - _Requirements: 2.1, 2.2, 2.4, 2.5, 2.6_
  - [x] 2.3 Implement `classifyState(remainingMs)` in `src/domain/angerState.ts` with the boundary table
    - r > 72h calm; 24h < r ≤ 72h restless; 3h < r ≤ 24h angry; 0 ≤ r ≤ 3h furious; evaluated most-urgent-down for overlap resolution
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_
  - [x]* 2.4 Write property tests for computeAnger bounds and formula conformance
    - **Property 1: Anger bounds and formula conformance**
    - **Validates: Requirements 2.1, 2.2, 2.4, 2.5, 2.6, 11.1**
    - fast-check: for all generated created/deadline/now orderings, result ∈ [0, 1]; anchors: deadline==created → 1, now>=deadline → 1, full time remaining → 0
  - [x]* 2.5 Write property test for anger monotonicity
    - **Property 2: Anger monotonicity**
    - **Validates: Requirements 2.3, 11.2**
    - fast-check: for all tasks and now1 <= now2, computeAnger(..., now2) >= computeAnger(..., now1)
  - [x]* 2.6 Write property test for classification totality and boundaries
    - **Property 3: State classification totality and boundary correctness**
    - **Validates: Requirements 3.1–3.5, 5.1**
    - fast-check: classifyState returns exactly one of the four states for all remaining values; boundary values 72h, 24h, 3h, 0 map per the table; poltergeist iff deadline - now < 0 (isPoltergeist)
  - [x] 2.7 Implement `isPoltergeist(task, now)` and `validateTaskInput(input, now)` in `src/domain/task.ts`
    - Poltergeist: deadline < now. Validation errors: EMPTY_TITLE (title empty after trim), DEADLINE_IN_PAST (deadline <= now)
    - _Requirements: 1.2, 1.3, 5.1_
  - [ ]* 2.8 Write property test for task input validation
    - **Property 11: Task input validation**
    - **Validates: Requirements 1.2, 1.3**
    - fast-check: whitespace-only title fails; deadline <= now fails; valid input succeeds

- [x] 3. Checkpoint - Domain layer verified
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Implement persistence layer with corrupt-data recovery
  - [x] 4.1 Implement `serialize` / `deserialize` in `src/persistence/serialize.ts` and a localStorage adapter (key 'deadline-graveyard.v1')
    - deserialize never throws: validates parsed shape (arrays, field types, finite numbers, non-empty strings, version === 1); returns initial empty state on null, malformed JSON, wrong schema, or unknown version; wrap setItem in try/catch with in-memory fallback
    - _Requirements: 8.1, 8.4, 8.5_
  - [ ]* 4.2 Write property test for serialization round-trip
    - **Property 4: Serialization round-trip**
    - **Validates: Requirements 8.2, 8.3, 11.3**
    - fast-check: deserialize(serialize(state)) deep-equals state for all generated valid AppStates
  - [ ]* 4.3 Write property test for corrupt input safety
    - **Property 5: Corrupt input discarded safely**
    - **Validates: Requirements 8.4**
    - fast-check: for all invalid strings, deserialize returns empty initial state without throwing

- [x] 5. Implement injectable virtual clock
  - [x] 5.1 Implement `useVirtualClock` in `src/clock/useVirtualClock.ts` plus MockClock/FixedClock test doubles implementing the same `now()` interface
    - now(): real time + offset; offset clamped to [0, 7 days]; setOffset triggers immediate recompute; tick at most 30s (default 5s) via setInterval; offset is component state only (never serialized, resets to 0 on reload)
    - _Requirements: 2.7, 2.8, 12.2, 12.4, 12.6_
  - [ ]* 5.2 Write unit tests for the virtual clock
    - Test offset clamping, immediate recompute on setOffset, tick interval, reload resets offset to 0, anger derived from Virtual Clock when offset > 0
    - _Requirements: 2.7, 2.8, 12.4, 12.6_

- [x] 6. Implement state management (AppStateProvider)
  - [x] 6.1 Implement `AppStateProvider` with useReducer: ADD_TASK, LAY_TO_REST, BANISH, HYDRATE actions, persistence effect, and memoized selectors (anger, state, poltergeist, stats) computed against the clock's now()
    - ADD_TASK records createdAt from clock.now(); LAY_TO_REST removes task, appends tombstone { id, title, course, completedAt }; BANISH removes task with no tombstone; derived data never stored; every persisted-data mutation serializes to localStorage
    - _Requirements: 1.4, 1.5, 6.1, 6.3, 6.4, 6.7, 8.1, 8.2_
  - [x]* 6.2 Write property tests for lay-to-rest transition
    - **Property 6: Lay-to-rest transition**
    - **Validates: Requirements 6.1, 6.3, 6.4**
    - fast-check: for any state with an active task, reducer removes it, appends matching tombstone, leaves other tasks/tombstones unchanged
  - [x]* 6.3 Write property test for banish transition
    - **Property 7: Banish transition**
    - **Validates: Requirements 6.7, 6.8**
    - fast-check: BANISH removes the task, tombstones unchanged, no new tombstone; cancel (no action) leaves state unchanged

- [x] 7. Implement ghost visual mapping
  - [x] 7.1 Implement `ghostStyleFor(anger, state)` in `src/visual/ghostStyle.ts` (scale 1.0–1.6, speed 1.0–3.0, color pale #e8e8f0 → green #7bd88f → red #e05252 lerp; text uses fixed high-contrast tokens, never the interpolated color)
    - _Requirements: 4.2, 4.3, 4.4, 9.1_
  - [ ]* 7.2 Write property test for ghost visual monotonicity and bounds
    - **Property 10: Ghost visual parameters monotone and bounded**
    - **Validates: Requirements 4.2, 4.4**
    - fast-check: for anger a1 <= a2, scale and speed are non-decreasing and stay within documented ranges

- [x] 8. Implement stats functions
  - [x] 8.1 Implement `computeStreak`, `computeLaidToRestCount`, `mostHauntedCourse` in `src/domain/stats.ts`
    - Streak: consecutive local calendar days ending today (or yesterday if no completion today) each with ≥1 completion; 0 if none. Most haunted: course with greatest active ghost + poltergeist count; null if no active tasks
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_
  - [ ]* 8.2 Write property test for streak model equivalence
    - **Property 8: Streak model equivalence**
    - **Validates: Requirements 7.2, 7.5**
    - fast-check: computeStreak matches a reference consecutive-day-run implementation for all generated completion sets
  - [ ]* 8.3 Write property test for most haunted course
    - **Property 9: Most haunted course correctness**
    - **Validates: Requirements 7.3, 7.4**
    - fast-check: returned course has maximal active count and belongs to some active task; null when no active tasks

- [x] 9. Checkpoint - State, clock, and stats layers verified
  - Ensure all tests pass, ask the user if questions arise.

- [x] 10. Implement app shell and add-task form
  - [x] 10.1 Implement `AppShell` with `Header` (view tabs, ghost count), view-switching state, and shared layout with high-contrast text tokens on dark background
    - _Requirements: 9.1, 9.2, 9.5_
  - [x] 10.2 Implement `AddTaskForm` with title, course, and deadline (date + time) inputs, inline validation errors, preserved values on failure, and ADD_TASK dispatch on success
    - Validate via `validateTaskInput` using the Virtual Clock for "deadline in past" checks
    - _Requirements: 1.1, 1.2, 1.3, 12.5_
  - [ ]* 10.3 Write component tests for the add-task form
    - Valid submission adds a ghost; empty title shows error and does not dispatch; past deadline (via MockClock) shows error; state unchanged on failure
    - _Requirements: 1.1, 1.2, 1.3_

- [x] 11. Implement Haunted House view with animated ghosts
  - [x] 11.1 Implement `HauntedHouseView` with `GhostList`, `Ghost`, and `EmptyState`
    - Ghost uses Framer Motion: animate scale, color, animation speed from ghostStyleFor; state-change transitions; EmptyState shows spooky message and CTA opening AddTaskForm when no active ghosts/poltergeists
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_
  - [x] 11.2 Implement `PoltergeistShake` wrapper and reduced-motion fallbacks
    - Poltergeists get distinct visual + gentle screen shake on the house container; with prefers-reduced-motion (useReducedMotion), shake is disabled and a static "OVERDUE" red badge/border conveys overdue status; shake stops when the poltergeist is laid to rest
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  - [ ]* 11.3 Write component tests for Haunted House view and poltergeists
    - Empty state renders with CTA, CTA opens form; mocked past-now clock renders poltergeist visual; reduced-motion mocked → no shake animation, badge shown; ghost visual attributes vary with anger/state (snapshotted via ghostStyleFor)
    - _Requirements: 4.1, 4.5, 4.6, 5.1, 5.2, 5.3_

- [x] 12. Implement lay-to-rest, banish, and Graveyard view
  - [x] 12.1 Implement lay-to-rest control on Ghost (fade-out via Framer Motion, direct transition under reduced motion) and `GraveyardView` with `TombstoneList` / `Tombstone` showing title, course, completion date
    - LAY_TO_REST dispatch with completedAt = clock.now(); ghost stops rendering including poltergeist shake
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_
  - [x] 12.2 Implement `BanishConfirmDialog` and banish control
    - Confirmation required before delete; confirm dispatches BANISH (no tombstone); cancel keeps task unchanged; dialog labeled and keyboard-operable
    - _Requirements: 6.6, 6.7, 6.8, 9.3, 9.5_
  - [ ]* 12.3 Write component tests for lay-to-rest, tombstones, and banish flow
    - Lay-to-rest removes ghost, adds tombstone with title/course/date, stats count increments; banish cancel keeps task, confirm deletes with no tombstone; reduced-motion skips fade-out
    - _Requirements: 6.1, 6.2, 6.6, 6.7, 6.8, 7.1_

- [x] 13. Implement Stats view
  - [x] 13.1 Implement `StatsView` with `LaidToRestCount`, `StreakCard`, and `MostHauntedCourseCard`
    - Count of laid-to-rest tasks; streak from completion timestamps; most haunted course from active ghosts + poltergeists; "no haunted course" message when none active
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_
  - [ ]* 13.2 Write unit/component tests for Stats view
    - Count matches tombstones; streak card reflects computeStreak; empty active set shows no-haunted-course message
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 14. Implement Time Travel demo mode
  - [x] 14.1 Implement `TimeTravelPanel` with hidden-by-default toggle (small on-screen button + Shift+T keyboard shortcut) and a 0–7 day offset slider
    - Slider changes call setOffset causing immediate recompute of anger, state, and poltergeist status via Virtual Clock; offset returns to 0 resets to real time; offset never persisted
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6_
  - [ ]* 14.2 Write component tests for Time Travel
    - Panel hidden by default; revealing and moving slider drives a task calm → restless → angry → furious → poltergeist (MockClock); offset 0 uses real time; reload resets offset
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.6_

- [x] 15. Implement accessibility and responsive polish
  - [x] 15.1 Audit and fix accessibility: WCAG AA contrast token pairs (unit check on the token palette), accessible labels for all icon-only controls, keyboard operability for every control, no horizontal scrolling below 768px, reduced motion across decorative animations
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_
  - [ ]* 15.2 Write accessibility unit/component tests
    - Contrast ratio check on token palette (≥ 4.5:1 normal text); icon-only buttons expose accessible labels; tab/keyboard interaction reaches and operates all controls
    - _Requirements: 9.1, 9.3, 9.5_

- [x] 16. Final verification
  - [x] 16.1 Run full verification: `tsc --noEmit`, `vitest --run` (all property, unit, and component tests), and `vite build`
    - Confirm all tests pass and the production build succeeds; confirm LICENSE and README.md untouched
    - _Requirements: 10.1, 10.4, 11.1, 11.2, 11.3, 11.4_

- [x] 17. Fix Safari deadline parsing in AddTaskForm
  - [x] 17.1 Build the deadline Date from numeric parts (new Date(y, m-1, d, hh, mm)) instead of parsing a combined string, so a valid future deadline is accepted in Safari, Chrome and Firefox; run the full test suite to verify

- [x] 18. Costume Contest visual polish
  - [x] 18.1 Haunted house scene background (night sky gradient, glowing moon, drifting fog layers at the bottom, faint stars, haunted house silhouette) and custom inline SVG ghosts with distinct faces per state (calm smile, restless worried eyes, angry frown with brows, furious fangs and glowing red eyes); poltergeists flicker with a cracked/tattered look
  - [x] 18.2 Graveyard view tombstones as engraved-looking SVG, grass and fog, ascending fade animation on lay-to-rest; Creepster (headings) + Inter (body) Google Fonts, spooky micro-copy, prefers-reduced-motion everywhere, WCAG AA text contrast, mobile layout under 768px

- [x] 19. Write README.md
  - [x] 19.1 Project pitch, feature list with emoji, anger formula, Time Travel demo mode docs (Shift+T, summon demo ghosts), tech stack, how Kiro was used (spec-driven development, steering, agent hook, property-based tests with fast-check), setup instructions; keep existing license reference

- [ ] 20. Calendar import (.ics): parser, serializer, preview filtering, ImportDialog
  - [ ] 20.1 Create `src/import/types.ts` and `src/import/icsParse.ts`
    - `CalendarEvent`, `ParseResult`; hand-written RFC 5545 subset parser: unfold lines, collect `VEVENT` blocks, discard unterminated blocks, map SUMMARY / DTSTART-else-DUE / CATEGORIES-else-LOCATION-else "Imported", handle UTC, floating/TZID and `VALUE=DATE` (23:59 local) values, TEXT unescaping; skip invalid events and count them; wrap in try/catch so it never throws
    - _Requirements: 13.1, 13.3, 13.4, 13.5, 13.6, 13.7, 13.14, 13.15_
  - [ ] 20.2 Implement `src/import/icsSerialize.ts`
    - Emit VCALENDAR/VEVENT with UID, DTSTAMP, DTSTART (UTC), SUMMARY, CATEGORIES; escape TEXT, fold lines at 75 octets, CRLF endings
    - _Requirements: 13.16, 13.17_
  - [ ] 20.3 Implement `src/import/importPreview.ts` and `src/import/index.ts`
    - `eventKey`, `filterImportable` (drop past events, events matching active tasks, later repeats; order-preserving), `buildImportPreview` (all checked), `tasksFromPreview` (checked only, `createdAt = now`)
    - _Requirements: 13.8, 13.9, 13.10, 13.11_
  - [ ] 20.4 Write property test: parser never throws
    - **Property 12: ICS parser never throws**
    - **Validates: Requirements 13.14, 13.15, 18.2**
    - fast-check over arbitrary strings, truncated VEVENT blocks and near-valid ICS text (`numRuns` ≥ 100)
  - [ ] 20.5 Write property test: ICS round-trip
    - **Property 13: ICS round-trip**
    - **Validates: Requirements 13.16, 13.17, 18.2**
    - `parseIcs(serializeIcs(events)).events` deep-equals `events` for generated valid events (whole-second deadlines, trimmed titles/courses without control characters)
  - [ ] 20.6 Write property test: import filtering excludes past and duplicate events
    - **Property 14: Import filtering excludes past and duplicate events**
    - **Validates: Requirements 13.8, 13.9, 18.1**
  - [ ] 20.7 Write property test: import filtering is idempotent
    - **Property 15: Import filtering is idempotent**
    - **Validates: Requirements 13.9, 18.1**
  - [ ] 20.8 Add `IMPORT_TASKS` action to `src/state/appStateReducer.ts`
    - Append tasks like `ADD_DEMO_TASKS`; persisted via the existing effect
    - _Requirements: 13.11_
  - [ ] 20.9 Implement `ImportDialog`, `useFocusTrap` hook, and the "Import from calendar (.ics)" button in `Header`
    - Hidden `<input type="file" accept=".ics,text/calendar">`, `File.text()` read (no network), 2 MB limit with inline error, preview list with labelled checkboxes (all checked), "Summon N ghosts" disabled when none checked, Cancel makes no change, empty preview shows "No upcoming events were found in this file."; `role="dialog"`, `aria-modal`, Escape closes; uses Virtual Clock `now()`
    - _Requirements: 13.1, 13.2, 13.10, 13.11, 13.12, 13.13, 9.3, 9.5, 8.5_
  - [ ]* 20.10 Write component tests for the import flow
    - Preview shows all boxes checked; unchecking one then confirming creates only checked tasks; Cancel creates none; all-duplicate or all-past file shows the empty message; unreadable/oversized file shows inline error
    - _Requirements: 13.10, 13.11, 13.12, 13.13_

- [ ] 21. Ghost alerts, spooky sounds, and settings persistence
  - [ ] 21.1 Implement `src/settings/settings.ts` and `SettingsProvider.tsx`
    - `Settings` (`alertsEnabled`, `soundEnabled`, `onboardingCompleted`), `defaultSettings`, `serializeSettings`, never-throwing `deserializeSettings`, localStorage key `deadline-graveyard.settings.v1`, writes wrapped in try/catch; wrap the app in the provider in `src/main.tsx`
    - _Requirements: 14.10, 15.9, 17.4_
  - [ ] 21.2 Write property test: settings round-trip and corruption safety
    - **Property 19: Settings round-trip and corruption safety**
    - **Validates: Requirements 14.10, 15.9, 18.1**
  - [ ] 21.3 Implement `src/alerts/alertTracker.ts`
    - `observeAlerts(prev, tasks, now)`: baseline on first observation, emit only on transitions into `furious` or `poltergeist`, drop tasks no longer active
    - _Requirements: 14.3, 14.4, 14.5, 14.8_
  - [ ] 21.4 Write property test: alert fires exactly once per transition
    - **Property 16: Alert fires exactly once per transition**
    - **Validates: Requirements 14.3, 14.4, 14.5, 14.8, 18.1**
  - [ ] 21.5 Implement `src/alerts/notificationPlan.ts` and `src/alerts/notifier.ts`
    - `shouldNotify`, `planNotifications` (tag `taskId:kind`), `requestPermission` (only from a click handler), `show`
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.6, 14.7_
  - [ ] 21.6 Write property test: notifications respect gating
    - **Property 17: Notifications respect gating**
    - **Validates: Requirements 14.2, 14.3, 14.4, 14.6, 14.7, 18.1**
  - [ ] 21.7 Implement `src/sound/recipes.ts` and `src/sound/soundEngine.ts` (Web Audio)
    - Pure `recipeFor(kind)` for `furious`, `poltergeist`, `laidToRest` (`totalMs` ≤ 2000, gain ≤ 0.3); adapter with `isSoundSupported`, `unlock`, `play`; oscillator synthesis only, no audio files; unsupported or blocked audio is a no-op
    - Add unit tests for recipe limits
    - _Requirements: 15.1, 15.2, 15.7, 15.8_
  - [ ] 21.8 Wire alerts and sounds with a `useAlerts` hook
    - Notifications driven by `RealClock.now()` so Time Travel never notifies; sounds driven by the Virtual Clock; play `laidToRest` after a successful `LAY_TO_REST`; nothing plays when the toggle is off
    - _Requirements: 14.3, 14.4, 14.9, 15.3, 15.4, 15.5_
  - [ ] 21.9 Implement `SettingsMenu` in `Header`
    - "Enable ghost alerts" button (hidden without `Notification` support; shows blocked message when permission is denied; never requests on load), "Spooky sounds" `role="switch"` toggle (default off, hidden when unsupported, calls `unlock()` in the click handler, never auto-enabled under reduced motion); wraps below tabs under 768px
    - _Requirements: 14.1, 14.2, 14.6, 14.7, 14.10, 15.1, 15.6, 15.7, 15.8, 15.9, 9.2, 9.3, 9.5_
  - [ ]* 21.10 Write component tests for alerts and sound
    - Mocked `Notification`: one call per transition with title and course; denied permission shows message and sends nothing; no `Notification` hides the control; mocked Web Audio: `unlock()` called in the toggle click, one `play` per transition, none when off
    - _Requirements: 14.3, 14.4, 14.6, 14.7, 15.3, 15.4, 15.7_

- [ ] 22. Installable PWA with offline support
  - [ ] 22.1 Add `public/manifest.webmanifest` and link it from `index.html`
    - name, short_name, start_url `/`, scope, `display: standalone`, background/theme color `#0b0a12`, icons; add `theme-color` meta and SVG favicon link
    - _Requirements: 16.1, 16.2_
  - [ ] 22.2 Add icons: `public/icons/ghost.svg`, `icon-192.png`, `icon-512.png`, and `scripts/generate-icons.mjs`
    - Rasterize the SVG once with the script and commit the PNGs
    - _Requirements: 16.2_
  - [ ] 22.3 Configure `vite-plugin-pwa` in `vite.config.ts`
    - Add the dev dependency; Workbox `generateSW`, `manifest: false`, `injectRegister: false`, `registerType: 'autoUpdate'`, precache `html,js,css,svg,png,webmanifest,woff2`, `navigateFallback: '/index.html'`, `cleanupOutdatedCaches`, `skipWaiting`, `clientsClaim`, StaleWhileRevalidate runtime cache for Google Fonts hosts only
    - _Requirements: 16.4, 16.5, 16.6, 16.8_
  - [ ] 22.4 Implement `src/pwa/register.ts` and call it from `src/main.tsx`
    - Register after `load` only in production builds, with `serviceWorker` support and a secure context; failures caught and logged with `console.warn`
    - _Requirements: 16.3, 16.7_
  - [ ]* 22.5 Write tests for manifest and registration
    - Manifest has required fields and icons; `registerServiceWorker()` is a no-op when not secure or not production and calls `navigator.serviceWorker.register` otherwise (stubbed)
    - _Requirements: 16.1, 16.2, 16.3, 16.7_

- [ ] 23. First-run onboarding and undo
  - [ ] 23.1 Add `undoId` to `LAY_TO_REST` and `BANISH` and create `src/state/sessionReducer.ts`
    - `UndoEntry`, `SessionState`, `UNDO` (re-insert at `min(index, length)`, remove matching tombstone, no-op on stale id), `DISMISS_UNDO`; a new lay-to-rest or banish replaces the pending entry; `undo` is never persisted
    - _Requirements: 17.8, 17.9, 17.10, 17.11, 17.12_
  - [ ] 23.2 Write property test: undo round-trip
    - **Property 18: Lay-to-rest / banish undo round-trip**
    - **Validates: Requirements 17.10, 17.14, 18.2**
    - Include unit tests for entry replacement and stale-id no-ops
  - [ ] 23.3 Integrate `sessionReducer` into `AppStateProvider`
    - Generate `undoId`, start a 6000 ms real-time timer that dispatches `DISMISS_UNDO`, clear the previous timer on replacement and unmount; persist only `session.app`
    - _Requirements: 17.9, 17.11, 17.12_
  - [ ] 23.4 Implement `UndoToast` in `ToastHost`
    - `role="status"`, `aria-live="polite"`, text "Ghost laid to rest." / "Ghost banished.", keyboard-reachable Undo button, keyed by entry id, no animation under reduced motion
    - _Requirements: 17.8, 17.10, 17.13, 9.4, 9.5_
  - [ ] 23.5 Implement `src/components/onboardingModel.ts` and `OnboardingOverlay`
    - Pure `advance(step, action)`; three steps (ghosts, anger, lay to rest) reusing `GhostSvg`; shown while `onboardingCompleted` is false; Skip, Escape and finishing set it true; `role="dialog"`, `aria-modal`, `aria-labelledby`, focus trap and focus restore via `useFocusTrap`; instant step swap under reduced motion
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6, 17.7_
  - [ ]* 23.6 Write component tests for undo
    - Toast is a polite live region; Undo restores ghost and removes tombstone; mocked 6 s timer finalizes and dismisses; a second action replaces the toast
    - _Requirements: 17.10, 17.11, 17.12, 17.13_
  - [ ]* 23.7 Write component tests for onboarding
    - Appears on first run; Next goes through three steps in order; Skip and Escape persist completion; focus trapped and restored; not shown when already completed
    - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5, 17.6_

- [ ] 24. Checkpoint - Requirements 13-17 features verified
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 25. Implement remaining optional property-based tests from the original plan
  - Original tasks 2.4, 2.5, 2.6, 6.2 and 6.3 are already done. The sub-tasks below implement the optional property tests that are still unchecked in tasks 2, 4, 7 and 8. When each passes, also tick its original task (2.8, 4.2, 4.3, 7.2, 8.2, 8.3).
  - [ ] 25.1 Implement the property test from task 2.8 (task input validation)
    - **Property 11: Task input validation**
    - **Validates: Requirements 1.2, 1.3**
  - [ ] 25.2 Implement the property test from task 4.2 (serialization round-trip)
    - **Property 4: Serialization round-trip**
    - **Validates: Requirements 8.2, 8.3, 11.3**
  - [ ] 25.3 Implement the property test from task 4.3 (corrupt input discarded safely)
    - **Property 5: Corrupt input discarded safely**
    - **Validates: Requirements 8.4**
  - [ ] 25.4 Implement the property test from task 7.2 (ghost visual monotonicity and bounds)
    - **Property 10: Ghost visual parameters monotone and bounded**
    - **Validates: Requirements 4.2, 4.4**
  - [ ] 25.5 Implement the property test from task 8.2 (streak model equivalence)
    - **Property 8: Streak model equivalence**
    - **Validates: Requirements 7.2, 7.5**
  - [ ] 25.6 Implement the property test from task 8.3 (most haunted course)
    - **Property 9: Most haunted course correctness**
    - **Validates: Requirements 7.3, 7.4**

- [ ] 26. Kiro tooling: hooks, custom agent, steering
  - [ ] 26.1 Add hook `.kiro/hooks/a11y-on-save.json`
    - `PostFileSave` trigger with matcher for `src/components/**/*.tsx` that asks the agent to check changed components for accessible labels, keyboard operation, contrast tokens, and reduced-motion handling; check existing files in `.kiro/hooks` first to avoid duplicates
    - _Requirements: 9.1, 9.3, 9.4, 9.5_
  - [ ] 26.2 Add hook `.kiro/hooks/requirements-change-reminder.json`
    - Fires when `.kiro/specs/deadline-graveyard/requirements.md` is saved and reminds the agent to update design.md and tasks.md and keep the dependency graph consistent
    - _Requirements: 18.1_
  - [ ] 26.3 Add custom agent `.kiro/agents/spooky-a11y-reviewer` (Kiro agent config file)
    - Read-only review of `src/components` against WCAG 2.1 AA and the Requirement 9 criteria, with spooky-theme awareness (contrast on the dark background, reduced motion, focus visibility)
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_
  - [ ] 26.4 Add steering file `.kiro/steering/testing.md`
    - Vitest `--run` (never watch), fast-check with `numRuns` ≥ 100 and the `Feature: deadline-graveyard, Property N: <text>` tag, injectable clock instead of `Date.now()`, pure-function-first testing, mocks for browser APIs
    - _Requirements: 11.1, 11.4, 18.1, 18.3, 18.4_

- [ ] 27. Documentation
  - [ ] 27.1 Update `README.md`
    - Add sections for calendar import, ghost alerts, spooky sounds, install/offline use, onboarding and undo; keep the license reference and existing content
    - _Requirements: 10.4_
  - [ ] 27.2 Create `docs/KIRO_USAGE.md`
    - Describe how Kiro was used: spec-driven workflow, steering files, hooks, the spooky-a11y-reviewer agent, and property-based testing
    - _Requirements: 10.4_

- [ ] 28. Final verification
  - [ ] 28.1 Run `tsc --noEmit`, `vitest --run`, and `vite build`
    - Confirm all tests pass (including every property test in Requirement 18), the production build emits the manifest and service worker, and LICENSE is unchanged
    - _Requirements: 10.1, 18.5_

## Notes

- Tasks marked with `*` are optional (test-related) and can be skipped for a faster MVP, though the design's correctness properties are the primary quality gate
- Each task references specific requirements for traceability
- Checkpoints (3, 9) ensure incremental validation before UI wiring begins
- Property tests validate the 19 correctness properties from the design (11 original plus Properties 12-19 added in tasks 20-23); unit and component tests cover rendering, animation wiring, and persistence behaviors
- All time-dependent code (form validation, anger, poltergeist detection, stats) goes through the injectable Virtual Clock; `Date.now()` is called only inside the clock
- The Time Travel offset is deliberately never serialized so it resets to 0 on reload

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3", "2.7"] },
    { "id": 2, "tasks": ["2.4", "2.5", "2.6", "2.8"] },
    { "id": 3, "tasks": ["3"] },
    { "id": 4, "tasks": ["4.1"] },
    { "id": 5, "tasks": ["4.2", "4.3", "5.1"] },
    { "id": 6, "tasks": ["5.2", "6.1", "7.1", "8.1"] },
    { "id": 7, "tasks": ["6.2", "6.3", "7.2", "8.2", "8.3"] },
    { "id": 8, "tasks": ["9"] },
    { "id": 9, "tasks": ["10.1", "10.2"] },
    { "id": 10, "tasks": ["10.3", "11.1", "11.2"] },
    { "id": 11, "tasks": ["11.3", "12.1", "12.2"] },
    { "id": 12, "tasks": ["12.3", "13.1", "14.1"] },
    { "id": 13, "tasks": ["13.2", "14.2", "15.1"] },
    { "id": 14, "tasks": ["15.2"] },
    { "id": 15, "tasks": ["16.1"] },
    { "id": 16, "tasks": ["17.1"] },
    { "id": 17, "tasks": ["18.1"] },
    { "id": 18, "tasks": ["18.2"] },
    { "id": 19, "tasks": ["19.1"] },
    { "id": 20, "tasks": ["20.1", "21.1", "21.3", "21.7", "22.1", "22.2", "23.1"] },
    { "id": 21, "tasks": ["20.2", "20.3", "21.2", "21.4", "21.5", "22.3", "23.2"] },
    { "id": 22, "tasks": ["20.4", "20.5", "20.6", "20.7", "20.8", "21.6", "22.4"] },
    { "id": 23, "tasks": ["20.9", "22.5", "23.3"] },
    { "id": 24, "tasks": ["20.10", "23.4"] },
    { "id": 25, "tasks": ["21.8", "23.6"] },
    { "id": 26, "tasks": ["21.9"] },
    { "id": 27, "tasks": ["21.10", "23.5"] },
    { "id": 28, "tasks": ["23.7"] },
    { "id": 29, "tasks": ["24"] },
    { "id": 30, "tasks": ["25.1", "25.2", "25.3", "25.4", "25.5", "25.6", "26.1", "26.2", "26.3", "26.4"] },
    { "id": 31, "tasks": ["27.1", "27.2"] },
    { "id": 32, "tasks": ["28.1"] }
  ]
}
```
