# How Kiro Was Used

Deadline Graveyard was built with Kiro. This document describes the Kiro features used and where their files live in the repository.

## Spec-driven workflow

The feature is specified in `.kiro/specs/deadline-graveyard/` using the requirements-first workflow (see `.config.kiro`):

| File | Purpose |
|---|---|
| `requirements.md` | Glossary and numbered requirements with acceptance criteria. |
| `design.md` | Architecture, module layout, and the numbered correctness properties (Property 1, 2, ...). |
| `tasks.md` | Implementation plan. Each task lists the requirements it satisfies (`_Requirements: X.Y_`) and a task dependency graph. |

Implementation proceeded task by task. Each task was checked against its referenced requirements, and tasks were marked complete as they were verified. Later additions (calendar import, ghost alerts, spooky sounds, install/offline use, onboarding and undo) were added to the same spec rather than built ad hoc.

## Steering files

`.kiro/steering/` holds two files with `inclusion: always`, so they apply to every Kiro interaction in this project:

- `design-system.md`: the haunted but not gory theme, the color tokens (background `#0b0a12`, surface `#16141f`, text, muted text, accent purple, ghost colors), the rule that all text/background pairs meet WCAG AA, typography (Creepster for headings only, Inter for body text), and ghost styling rules.
- `testing.md`: test conventions. Run Vitest in single-run mode (`npx vitest --run`), use fast-check with at least 100 runs per property, tag each property test, and implement only properties named in the design document.

## Hooks

`.kiro/hooks/` contains three hooks that run on file save:

| Hook | Trigger and matcher | Action |
|---|---|---|
| `run-domain-tests-on-save.json` | Save of `src/domain/*.ts(x)` | Runs `npx vitest --run` and reports failing tests. |
| `a11y-on-save.json` | Save of `src/components/*.tsx` | Asks the agent to review the component for accessible labels, keyboard operation, contrast tokens, and reduced-motion handling (Requirements 9.1, 9.3, 9.4, 9.5). |
| `requirements-change-reminder.json` | Save of `.kiro/specs/deadline-graveyard/requirements.md` | Asks the agent to update `design.md` and `tasks.md` so they stay consistent, including the task dependency graph. |

## The spooky-a11y-reviewer agent

`.kiro/agents/spooky-a11y-reviewer.json` defines a custom, read-only accessibility reviewer. Its tools are limited to `fs_read`, `grep`, and `glob`, so it reports findings and never edits files. It reviews `src/components`, `src/index.css`, and `src/components/tokens.ts` against WCAG 2.1 AA and Requirement 9 (contrast, responsive layout below 768px, accessible names, reduced motion, keyboard operation), taking the dark spooky theme into account, for example dim text, anger-state colors, and text over glows or SVG scenes.

### Fixes from an accessibility review against its checklist

Kiro reviewed `src/components` against this agent's checklist (the Kiro assistant did the review directly; the `spooky-a11y-reviewer` agent was not invoked, and the findings are not its output). The review failed Requirements 9.4 and 9.5 on three points, which are now fixed:

- **Reduced motion (9.4).** `App.tsx` already wraps the app in `<MotionConfig reducedMotion="user">`. The ghost's layout, spring-scale and mount animations (`Ghost.tsx`) and the poltergeist return-to-rest animation (`PoltergeistShake.tsx`) are now also explicitly instant when `useReducedMotion()` is true.
- **Import dialog focus trap (9.5).** The hidden file input was the first match for the trap's selector, so initial focus and Tab wrapping failed. `useFocusTrap` now skips `tabindex="-1"` and non-rendered elements and accepts an `initialFocus` ref. `ImportDialog` focuses the visible "Choose .ics file" button, and the file input has `tabIndex={-1}` and `aria-hidden`.
- **Keyboard Undo (9.5).** The Undo toast moves focus to its Undo button when it appears and returns focus to the next ghost, or `<main>`, when it goes away. Ctrl/Cmd+Z undoes the pending action outside text fields. Hovering or focusing the toast pauses the 6 s timer and leaving restarts it. The initial automatic focus does not pause the timer, so the 6 s window in Requirement 17.11 still applies to it.

## Property-based testing with fast-check

Correctness properties are listed in the "Correctness Properties" section of `design.md` and implemented with [fast-check](https://fast-check.dev/) (a dev dependency) running under Vitest. Conventions come from `.kiro/steering/testing.md`:

- Property files are named `*.pbt.test.ts` and sit next to the code they test, for example `src/domain/anger.pbt.test.ts`, `src/persistence/serialize.roundtrip.pbt.test.ts`, `src/import/ics.roundtrip.pbt.test.ts`, `src/alerts/alertTracker.once.pbt.test.ts`, and `src/state/sessionReducer.undo.pbt.test.ts`.
- Each test is tagged `Feature: deadline-graveyard, Property N: <text>` matching the design document, and carries a `**Validates: Requirements X.Y**` comment.
- Properties cover pure logic: the anger formula and monotonicity, state classification, serialization round-trips and corrupt-input handling, ICS parse/export, import preview, alert gating, and undo.
- Rendering, animation, and browser API adapters are covered by example and component tests instead.

Run everything with `npm test` (`vitest --run`).
