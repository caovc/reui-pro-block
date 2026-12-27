import { useId, useLayoutEffect } from "react";

// A portalled dialog can already have keyboard focus before the parent sheet's
// document listener knows a second layer is active. Handle only this dialog's
// Escape. Sibling popups and a child's own dialog keep their normal handlers.
export function useNestedDialogEscape(open: boolean, close: () => void) {
  const id = useId();
  useLayoutEffect(() => {
    if (!open) return;
    function dismiss(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.isComposing || event.defaultPrevented) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const layer = target.closest(
        '[role="dialog"],[role="alertdialog"],[role="menu"],[role="listbox"]',
      );
      if (layer?.getAttribute("data-nested-dialog") !== id) return;
      event.preventDefault();
      event.stopPropagation();
      close();
    }
    window.addEventListener("keydown", dismiss, true);
    return () => window.removeEventListener("keydown", dismiss, true);
  }, [open, close, id]);
  return id;
}
