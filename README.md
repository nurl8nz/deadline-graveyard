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
