import { useRef } from "react";
export function useCalendarOpener() {
  const add = useRef<HTMLButtonElement>(null);
  const origin = useRef<HTMLElement | null>(null);
  function remember(node?: EventTarget | null) {
    origin.current = node instanceof HTMLElement ? node : add.current;
  }
  function restore() {
    const node = origin.current;
    requestAnimationFrame(() => {
      (node?.isConnected && node.getClientRects().length ? node : add.current)?.focus({
        preventScroll: true,
      });
    });
  }
  return { add, remember, restore };
}
