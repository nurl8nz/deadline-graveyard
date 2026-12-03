# 👻 Deadline Graveyard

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

This project was built with [Kiro](https://kiro.dev).

- **Spec-driven development**: the feature was specified in `.kiro/specs/deadline-graveyard/` as `requirements.md`, `design.md` and `tasks.md`. Implementation followed the task list.
- **Steering file**: `.kiro/steering/design-system.md` is always included in context. It fixes the theme, color palette, fonts, ghost faces, motion rules (including reduced motion) and UI copy tone.
- **Agent hook**: `.kiro/hooks/run-domain-tests-on-save.json` ("Run domain tests on save") runs `npx vitest --run` whenever a file in `src/domain/` is saved, and reports failing tests.
- **Property-based tests**: fast-check tests cover the domain logic, such as anger monotonicity and bounds, anger state mapping, and the lay-to-rest and banish actions.

## License

MIT. See [LICENSE](LICENSE).
