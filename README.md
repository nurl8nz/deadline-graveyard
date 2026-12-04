# 👻 Deadline Graveyard

**Live demo:** [deadline-graveyard-three.vercel.app](https://deadline-graveyard-three.vercel.app)

Demo video: https://youtu.be/XdODOcnjP6A

A spooky deadline tracker for students. Every task is a ghost that haunts your screen, and the closer its deadline gets, the angrier it becomes. Miss the deadline and it turns into a poltergeist. Finish the task and you lay the ghost to rest under a tombstone.

It is a client-side app (React, Vite, TypeScript). Data lives in `localStorage`, with no backend.

## Features

- 🏚️ **Haunted house view**: each active task is an animated ghost. Anger drives its color (pale, green, red), size and expression.
- 😡 **Anger states**: calm, restless, angry and furious ghosts each get a different face.
- 📳 **Poltergeists**: overdue tasks shake. With `prefers-reduced-motion` they show a pulsing overdue badge instead.
- 🪦 **Graveyard view**: tasks you lay to rest leave a tombstone.
- 🧹 **Banish**: delete a task for good (with confirmation, no tombstone).
- 📊 **Stats**: ghosts laid to rest, streak of consecutive days, and most haunted course.
- ⏳ **Time Travel demo mode**: fast-forward the clock to watch ghosts get angry.
- 💾 **Persistence**: tasks, tombstones and stats survive reloads.

- 📅 **Calendar import**: bring in deadlines from an `.ics` file.
- 🔔 **Ghost alerts**: optional browser notifications when a ghost turns furious or becomes a poltergeist.
- 🔊 **Spooky sounds**: optional synthesized sound effects.
- 📲 **Install and offline use**: installable as a PWA that works offline after the first visit.
- 👋 **Onboarding**: a short first-run tour.
- ↩️ **Undo**: take back laying a ghost to rest or banishing it.

## Import from calendar (.ics)

Use the **Import from calendar (.ics)** button in the header.

1. Choose an `.ics` file (2 MB maximum). It is read in your browser. Nothing is uploaded.
2. Review the preview list of events and uncheck any you do not want.
3. Press **"Summon N ghosts"** to add the checked events as tasks. Nothing changes until you confirm.

Past events, events that match an active task (same title, course and deadline), and repeated entries in the file are left out of the preview. If the file is too large, unreadable, or has no upcoming events, the dialog says so.

## Ghost alerts

Press **Enable ghost alerts** in the header and allow notifications when the browser asks. After that, a notification appears when an active ghost becomes **furious** or turns into a **poltergeist** (overdue). The permission prompt only appears after you click the button. If notifications are blocked, the app tells you to allow them in your browser settings. The button is hidden when the browser does not support notifications.

## Spooky sounds

The **Spooky sounds** switch in the header is off by default. When on, the app plays short sounds for a ghost turning furious, a poltergeist appearing, and a ghost laid to rest. The sounds are synthesized in the browser with the Web Audio API, so there are no audio files. The switch is hidden when the browser has no Web Audio support. Alerts and sound settings are saved in `localStorage`.

## Install and offline use (PWA)

The production build includes a web app manifest and a service worker (generated with `vite-plugin-pwa`). The service worker registers only in production builds served over HTTPS or `localhost`. Once the app has loaded, it works offline, and you can install it from your browser's install option. To try it locally:

```bash
npm run build
npm run preview
```

## Onboarding

On first launch, a three-step intro explains ghosts, rising anger and laying ghosts to rest. You can press **Skip** at any step. It is not shown again once finished or skipped.

## Undo

After you lay a ghost to rest or banish it, a toast with an **Undo** button appears for 6 seconds. Pressing Undo restores the task to its previous position and removes its tombstone. After 6 seconds the removal is final. Only the most recent removal can be undone.

## How anger works

Anger is a number from 0 to 1 based on how much of the task's time window has passed:

```
anger = clamp(1 - (deadline - now) / (deadline - created), 0, 1)
```

The state depends on the time left until the deadline:

| Time left       | State         |
| --------------- | ------------- |
| more than 72 h  | 😊 calm       |
| 24 to 72 h      | 😟 restless   |
| 3 to 24 h       | 😠 angry      |
| less than 3 h   | 🤬 furious    |
| overdue         | 👹 poltergeist |

## Time Travel demo mode

Time Travel lets you see the anger system work without waiting days.

- Open the panel with **Shift+T** or the small toggle button.
- Use the **0 to 7 day slider** to move the app's clock forward.
- Press **"Summon demo ghosts"** to create 5 sample tasks due at **+2 hours, +10 hours, +2 days, +5 days and -1 hour** (the last one starts overdue).
- The time offset is **never persisted**. Reloading the page returns to real time.

## Tech stack

- React 19, TypeScript, Vite 8
- Tailwind CSS 4
- Framer Motion for animation
- Vitest, Testing Library and jsdom for tests
- fast-check for property-based tests

## Getting started

```bash
npm install
npm run dev        # start the dev server
npm test           # run the test suite once (vitest --run)
npm run build      # production build
```

Other scripts: `npm run preview` serves the production build, and `npm run typecheck` runs `tsc --noEmit`.

## How Kiro was used
This project was built with [Kiro](https://kiro.dev). Everything Kiro-related lives in `.kiro/`. The full write-up is in [docs/KIRO_USAGE.md](docs/KIRO_USAGE.md).

- **Spec**: `.kiro/specs/deadline-graveyard/` holds `requirements.md`, `design.md` and `tasks.md`. Implementation followed the task list. The spec was extended later with requirements 13 to 18 (calendar import, ghost alerts, spooky sounds, install and offline use, onboarding and undo, and property-test coverage), plus matching design sections and tasks.
- **Steering files** (`.kiro/steering/`):
  - `design-system.md` fixes the theme, color palette, fonts, ghost faces, motion rules (including reduced motion) and UI copy tone.
  - `testing.md` sets test conventions: run Vitest in single-run mode, use fast-check with at least 100 runs per property, tag each property test, and use the injectable clock instead of `Date.now()`.
- **Hooks** (`.kiro/hooks/`, all triggered when a file is saved):
  - `run-domain-tests-on-save.json` ("Run domain tests on save"): when a file in `src/domain/` is saved, runs `npx vitest --run` and reports failing tests.
  - `a11y-on-save.json` ("Accessibility check on component save"): when a `.tsx` file in `src/components/` is saved, asks the agent to check accessible labels, keyboard operation, contrast tokens and reduced-motion handling, and to fix problems in that file.
  - `requirements-change-reminder.json` ("Requirements change reminder"): when `requirements.md` is saved, asks the agent to update `design.md` and `tasks.md` to match, including the task dependency graph.
- **Custom agent** (`.kiro/agents/spooky-a11y-reviewer.json`): a read-only accessibility reviewer for `src/components`. Its checklist covers WCAG 2.1 AA and Requirement 9 (contrast, responsive layout, accessible names, reduced motion, keyboard operation) with the dark spooky theme in mind. The accessibility work happened in three stages:
  1. **Earlier manual pass by the main Kiro agent**, following the same checklist (the custom agent was not used). It found:
     - low contrast on the "Lay to rest" button over the night scene and on form-field borders;
     - onboarding and add-task dialogs clipped on short screens;
     - an unlabeled date input;
     - focus lost after laying a ghost to rest, banishing it, or enabling alerts;
     - an Undo toast that covered the "Summon a ghost" button on phones;
     - scaled-up angry ghosts overlapping their neighbors.

     These were fixed, along with smaller items: the face stays readable on red ghosts, the ghost drawing is no longer announced twice, anger escalations are announced to screen readers, and dialogs trap focus and make the page behind them inert. Shift+T still opens Time Travel but is ignored while typing in a field.
  2. **A second manual review by the main Kiro agent** found, and then fixed, three problems: the Import dialog's focus trap broke on its hidden file input, the Undo toast was hard to reach by keyboard (it now takes focus, returns it afterwards, and supports Ctrl/Cmd+Z), and ghost layout, spring and mount animations were not explicitly gated for reduced motion (the app already had `MotionConfig reducedMotion="user"`).
  3. **A run of the `spooky-a11y-reviewer` agent itself**, after those fixes. It found no blockers and two major items, which were then fixed:
     - no `color-scheme: dark`, so native date and time pickers could show dark icons on the dark background (now set in `index.css` and `index.html`);
     - no in-app way to pause decorative infinite animation (WCAG 2.2.2). The header now has a "Calm the haunting" switch that stops ghost floating, fog, stars, flicker and shaking. It is saved in localStorage and works alongside the OS reduced-motion setting.

     The agent's minor items that were fixed: long course names now wrap instead of overflowing, the import checkboxes and their rows are larger, and a failed add-task submit moves focus to the first invalid field. Its other minor items are still open: low-contrast borders on some buttons, a redundant `role="status"` plus `aria-label` on the overdue badge and header count, a clipped title behind a `title` attribute, no required-field indicator, focus lost after the empty-state button closes the add-task form, a late tab position for "Summon a ghost", the non-remappable Shift+T shortcut, and an ungated 1 s stroke-color tween.
- **Property-based tests**: 18 `*.pbt.test.ts` files use fast-check. They cover the anger formula and state mapping, task validation, stats and most haunted course, serialization round-trips, `.ics` parsing and export, import preview, alert gating, settings, undo, lay to rest and banish, and the ghost visual style mapping.

## License

MIT. See [LICENSE](LICENSE).
