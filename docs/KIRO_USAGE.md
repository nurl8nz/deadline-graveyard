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

### Accessibility review history

1. **Earlier manual pass (main Kiro agent).** Kiro reviewed the components against this agent's checklist directly, without invoking the agent. It found low contrast on "Lay to rest" and form-field borders, clipped dialogs on short screens, an unlabeled date input, lost focus after lay to rest, banish and enabling alerts, an Undo toast covering the "Summon a ghost" button on phones, and overlapping scaled-up ghosts. All were fixed.
2. **Second manual review (main Kiro agent).** Three problems, since fixed:
   - **Import dialog focus trap (9.5).** The hidden file input was the first match for the trap's selector, so initial focus and Tab wrapping failed. `useFocusTrap` now skips `tabindex="-1"` and non-rendered elements and accepts an `initialFocus` ref. `ImportDialog` focuses the visible "Choose .ics file" button, and the file input has `tabIndex={-1}` and `aria-hidden`.
   - **Keyboard Undo (9.5).** The Undo toast moves focus to its Undo button when it appears and returns focus to the next ghost, or `<main>`, when it goes away. Ctrl/Cmd+Z undoes the pending action outside text fields. Hovering or focusing the toast pauses the 6 s timer. The automatic initial focus does not pause it, so the window in Requirement 17.11 still applies.
   - **Reduced motion (9.4).** `App.tsx` already wraps the app in `<MotionConfig reducedMotion="user">`. The ghost's layout, spring-scale and mount animations (`Ghost.tsx`) and the poltergeist return-to-rest animation (`PoltergeistShake.tsx`) are now also explicitly instant when `useReducedMotion()` is true.
3. **Run of the `spooky-a11y-reviewer` agent.** The agent ran after those fixes and reported no blockers. It found two major items, which were then fixed:
   - **Native pickers on the dark theme (9.1).** `index.css` sets `:root { color-scheme: dark; }` and `index.html` has `<meta name="color-scheme" content="dark">`. Verify the date and time picker icons in Chrome and Safari.
   - **"Calm the haunting" (WCAG 2.2.2).** `CalmToggle` in the header is a `role="switch"` button. `src/motion/calm.tsx` stores the choice in localStorage (`deadline-graveyard.calm.v1`, separate from the settings blob so its property test is unchanged), sets `data-calm="on"` on `<html>` for the CSS rules that stop the fog and stars, and switches `<MotionConfig>` to `reducedMotion="always"`. `useMotionReduced()` combines it with `prefers-reduced-motion` and is used by `Ghost`, `PoltergeistShake` and `HauntedScene`, so with calm on, ghosts stop floating, the flicker and shake stop, and poltergeists show the static OVERDUE border and badge.

   Minor items from the agent that were fixed:
   - Long course names wrap (`Ghost.tsx`, `StatsView.tsx`, `ImportDialog.tsx`).
   - Import checkboxes are 24px in 44px-high rows.
   - A failed add-task submit moves focus to the first invalid field, after the error message has rendered.

   Minor items still open: low-contrast borders on some text buttons (the icon-only time-travel toggle in particular), a redundant `role="status"` plus `aria-label` on the overdue badge and header count, a title clipped to two lines behind a `title` attribute, no required-field indicator, focus lost after the empty-state button closes the add-task form, the "Summon a ghost" button late in tab order, the Shift+T shortcut not being remappable, and an ungated 1 s stroke-color tween in `GhostSvg.tsx`.

## Property-based testing with fast-check

Correctness properties are listed in the "Correctness Properties" section of `design.md` and implemented with [fast-check](https://fast-check.dev/) (a dev dependency) running under Vitest. Conventions come from `.kiro/steering/testing.md`:

- Property files are named `*.pbt.test.ts` and sit next to the code they test, for example `src/domain/anger.pbt.test.ts`, `src/persistence/serialize.roundtrip.pbt.test.ts`, `src/import/ics.roundtrip.pbt.test.ts`, `src/alerts/alertTracker.once.pbt.test.ts`, and `src/state/sessionReducer.undo.pbt.test.ts`.
- Each test is tagged `Feature: deadline-graveyard, Property N: <text>` matching the design document, and carries a `**Validates: Requirements X.Y**` comment.
- Properties cover pure logic: the anger formula and monotonicity, state classification, serialization round-trips and corrupt-input handling, ICS parse/export, import preview, alert gating, and undo.
- Rendering, animation, and browser API adapters are covered by example and component tests instead.

Run everything with `npm test` (`vitest --run`).
