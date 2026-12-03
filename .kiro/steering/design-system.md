---
inclusion: always
---

# Design System — Deadline Graveyard

## Theme

Haunted, moody, playful-spooky — **not gory**. No blood, no horror-gore imagery; think friendly Halloween, not slasher.

- Dark night background with a subtle fog effect and a moonlight gradient (e.g. radial gradient from a soft pale-blue/violet top corner fading into the background).
- Graveyard set dressing (tombstones, dead trees, moon) is decorative and low-contrast so foreground UI stays readable.

## Color Palette (Tailwind tokens)

| Token | Hex | Use |
|---|---|---|
| `background` | `#0b0a12` | Page background |
| `surface` | `#16141f` | Cards, panels, dialogs, tombstones |
| `text` | `#f2eefc` | Primary text |
| `text-muted` | `#b9b3cc` | Secondary/label text |
| `accent-purple` | `#a78bfa` | Primary actions, links, focus rings |
| `ghost-pale` | `#e8e8f0` | Ghost body (calm) |
| `ghost-green` | `#7bd88f` | Ghost body (mid anger) |
| `ghost-red` | `#e05252` | Ghost body (high anger), overdue badges |

Rules:

- **All text/background pairs must meet WCAG AA** (4.5:1 normal text, 3:1 large text). Text is never rendered in an interpolated ghost color — ghost colors are for ghost bodies only; text always uses the fixed `text` / `text-muted` / `accent-purple` tokens.
- Prefer the surface color for grouping; use accent-purple sparingly for primary actions.
- When adding new UI, verify contrast against `#0b0a12` or `#16141f` before shipping.

## Typography

Google Fonts, loaded via `<link>` (or `@fontsource` if preferred at build time):

- **Creepster** — ONLY for the logo and big headings (view titles, empty-state headline). Never for body text, buttons, labels, or anything under ~24px.
- **Inter** — all body and UI text. Set as the default font family.

## Ghosts

- Ghosts are **custom inline SVG** components (no icon library ghosts, no emoji).
- Each ghost has an **expressive face that changes per anger state**:
  - `calm` — gentle smile
  - `restless` — worried look (raised brow, small frown)
  - `angry` — angry frown, narrowed eyes
  - `furious` — fangs bared, glaring eyes
- Ghost body color and scale follow the anger mapping (`ghostStyleFor`: pale → green → red; scale 1.0–1.6). Poltergeists get the shake treatment (or the static overdue badge under reduced motion).

## Motion

- Use **Framer Motion** for all animation (float, scale, shake, transitions).
- Ghosts float with a gentle idle bob/wobble loop.
- **Always respect `prefers-reduced-motion`**: gate all float/shake/fade animation with Framer Motion's `useReducedMotion()`. Reduced-motion fallbacks (pulsing overdue badge, instant transitions) are required, not optional.

## UI Copy Tone

Spooky puns, short and clear. Standard verbs:

- "Summon a ghost" (create a task)
- "Lay to rest" (complete a task)
- "Banish" (delete a task, no tombstone)

Keep body copy brief and functional; puns go in headings, buttons, and empty states — never at the cost of clarity.

## Layout & Tech

- **Mobile-first** responsive design; enhance upward with Tailwind breakpoints.
- **Tailwind CSS only** — no extra UI component libraries (no MUI, Chakra, shadcn, etc.). Build components from Tailwind utilities.
