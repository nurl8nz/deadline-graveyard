---
inclusion: always
---

# Testing Conventions — Deadline Graveyard

## Running tests

- Always run Vitest in single-run mode: `npx vitest --run` (or `npm test` if it maps to `vitest --run`). Never start watch mode; it never terminates.
- Run a single file with `npx vitest --run src/path/to/file.test.ts`.

## Property-based tests (fast-check)

- Use `fast-check` with `numRuns >= 100` for every property (the fast-check default of 100 is the floor; do not lower it).
- Each property test carries a tag in a comment and in the `describe`/`it` name, in exactly this form:

  `Feature: deadline-graveyard, Property N: <property text>`

  where `N` and the text match the property in `.kiro/specs/deadline-graveyard/design.md`.
- Add a `**Validates: Requirements X.Y, ...**` comment listing the requirements the property covers.
- Implement only properties named in the design document. Ask before adding new ones.
- Use constrained generators that match the real input space instead of filtering heavily.
- Name property files `*.pbt.test.ts`.

Example:

```ts
// Feature: deadline-graveyard, Property 4: Serialization round-trip
// **Validates: Requirements 8.2, 8.3, 11.3**
describe('Feature: deadline-graveyard, Property 4: Serialization round-trip', () => {
  it('deserialize(serialize(state)) deep-equals state', () => {
    fc.assert(fc.property(arbState, (s) => { /* ... */ }), { numRuns: 100 });
  });
});
```

## Time: use the injectable clock

- Never call `Date.now()` or `new Date()` in domain, state, or component code that affects behavior. Take `now` as a parameter or read it from the clock abstraction in `src/clock` (`useNow`, `ClockContext`).
- In tests, use `MockClock` or `FixedClock` and advance time explicitly. Do not depend on wall-clock time.

## Pure functions first

- Put logic in pure functions (anger calculation, stats, serialization, import filtering, notification planning, reducers) and test those directly, with unit tests for examples and edge cases plus property tests for invariants.
- Keep components thin. Component tests cover wiring and rendering, not logic that a pure-function test can cover.

## Mocking browser APIs

Browser APIs that jsdom lacks, or that have side effects, are replaced with test doubles. Mock only these boundaries, not the domain logic.

- `Notification`: `vi.stubGlobal('Notification', FakeNotification)` with a static `permission` and `requestPermission`. To test "unsupported", delete the property from `globalThis`.
- Web Audio (`AudioContext`): stub the global or the sound module so no real audio is created.
- Service worker: define `navigator.serviceWorker` with `Object.defineProperty(..., { configurable: true })` and a `register` mock.
- `window.matchMedia` (e.g. `prefers-reduced-motion`): define it with `Object.defineProperty(window, 'matchMedia', { writable: true, configurable: true, value: ... })`.
- Restore globals after each test (`vi.unstubAllGlobals()`, `vi.restoreAllMocks()`) so tests stay independent.
