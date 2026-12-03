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

- [ ] 9. Checkpoint - State, clock, and stats layers verified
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

## Notes

- Tasks marked with `*` are optional (test-related) and can be skipped for a faster MVP, though the design's correctness properties are the primary quality gate
- Each task references specific requirements for traceability
- Checkpoints (3, 9) ensure incremental validation before UI wiring begins
- Property tests validate the 11 correctness properties from the design; unit and component tests cover rendering, animation wiring, and persistence behaviors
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
    { "id": 19, "tasks": ["19.1"] }
  ]
}
```
