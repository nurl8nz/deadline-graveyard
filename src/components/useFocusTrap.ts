import { useEffect, type RefObject } from 'react';

/**
 * Elements that can receive keyboard focus. Anything with tabindex="-1"
 * is excluded (it is not in the tab order), which also covers visually
 * hidden helpers such as the ImportDialog's file input.
 */
const FOCUSABLE = [
  'button:not([disabled]):not([tabindex="-1"])',
  '[href]:not([tabindex="-1"])',
  'input:not([disabled]):not([tabindex="-1"])',
  'select:not([disabled]):not([tabindex="-1"])',
  'textarea:not([disabled]):not([tabindex="-1"])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/** False for elements that cannot take focus because they are not rendered. */
function isRendered(el: HTMLElement): boolean {
  if (el.closest('[hidden], [inert]')) return false;
  const style = getComputedStyle(el);
  return style.display !== 'none' && style.visibility !== 'hidden';
}

function focusableIn(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(isRendered);
}

/**
 * Traps Tab / Shift+Tab inside `ref` while `active`, moves focus into it on
 * activation (unless focus is already inside), and restores focus to the
 * previously focused element on deactivation or unmount.
 *
 * `initialFocus` names the element to focus on activation; it defaults to
 * the first focusable element in the container.
 */
export function useFocusTrap(
  ref: RefObject<HTMLElement | null>,
  active: boolean,
  initialFocus?: RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    if (!active) return;
    const container = ref.current;
    if (!container) return;
    const previous = document.activeElement as HTMLElement | null;

    if (!container.contains(document.activeElement)) {
      const first = initialFocus?.current ?? focusableIn(container)[0];
      (first ?? container).focus();
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Tab' || !container) return;
      const nodes = focusableIn(container);
      if (nodes.length === 0) {
        e.preventDefault();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const current = document.activeElement;
      const inside = container.contains(current);
      if (e.shiftKey && (current === first || !inside)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (current === last || !inside)) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previous?.focus?.();
    };
    // initialFocus is a stable ref object; only its value at activation matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, active]);
}
