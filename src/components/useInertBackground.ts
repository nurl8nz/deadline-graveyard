import { useEffect, type RefObject } from 'react';

/** How many open dialogs currently hold each element inert. */
const holds = new Map<Element, number>();

/** The direct child of <body> that contains `node`. */
function topLevelOf(node: HTMLElement): HTMLElement {
  let el = node;
  while (el.parentElement && el.parentElement !== document.body) el = el.parentElement;
  return el;
}

/**
 * Makes everything outside the dialog inert (not focusable, not clickable,
 * hidden from assistive tech) while it is mounted. The dialog must render
 * through a portal into <body> so its top-level node is a body child.
 *
 * Reference-counted so stacked dialogs release the page in the right order.
 *
 * Declare this hook BEFORE `useFocusTrap` in the same component: effect
 * cleanups run in declaration order, so the page becomes interactive again
 * before the trap restores focus to the opener (inert elements ignore focus()).
 */
export function useInertBackground(ref: RefObject<HTMLElement | null>, active = true): void {
  useEffect(() => {
    const dialog = ref.current;
    if (!active || !dialog) return;
    const own = topLevelOf(dialog);
    const held: Element[] = [];
    for (const child of Array.from(document.body.children)) {
      if (child === own) continue;
      const tag = child.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'LINK') continue;
      const count = holds.get(child) ?? 0;
      holds.set(child, count + 1);
      if (count === 0) child.setAttribute('inert', '');
      held.push(child);
    }
    return () => {
      for (const child of held) {
        const count = (holds.get(child) ?? 1) - 1;
        if (count <= 0) {
          holds.delete(child);
          child.removeAttribute('inert');
        } else {
          holds.set(child, count);
        }
      }
    };
  }, [ref, active]);
}
