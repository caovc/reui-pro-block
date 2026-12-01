import { useCallback, useEffect, useRef, useState } from "react";

type Placement = { side: "top" | "bottom"; align: "center" | "start" | "end"; sideOffset: number };
type TooltipState = Placement & { open: boolean; columnsEpoch: number };
type TooltipSize = { height: number; arrow: number };

function measurePlacement(trigger: HTMLButtonElement, size: TooltipSize): Placement {
  const anchor = trigger.getBoundingClientRect();
  const header = trigger
    .closest(".brand-scorecard-frame")
    ?.querySelector(".brand-scorecard-header");
  const controls = Array.from(
    header?.querySelectorAll<HTMLElement>("button, input, [role=combobox]") ?? [],
  )
    .map((control) => control.getBoundingClientRect())
    .filter(
      (rect) =>
        rect.width > 0 &&
        rect.height > 0 &&
        rect.bottom > 0 &&
        rect.top < innerHeight &&
        rect.right > 0 &&
        rect.left < innerWidth,
    );
  const sideOffset = controls.length
    ? Math.max(0, anchor.top - Math.min(...controls.map((rect) => rect.top)) + 4)
    : 0;
  // Clear the actual toolbar and native arrow while there is room above it.
  // At a viewport edge use the native positioner's compact bottom fallback.
  if (!size.height || anchor.top - size.arrow - sideOffset - size.height >= 4)
    return { side: "top", align: "center", sideOffset };
  return {
    side: "bottom",
    align: anchor.left + anchor.width / 2 < innerWidth / 2 ? "start" : "end",
    sideOffset: 0,
  };
}
const samePlacement = (left: Placement, right: Placement) =>
  left.side === right.side &&
  left.align === right.align &&
  Math.abs(left.sideOffset - right.sideOffset) < 0.25;

export function useBrandTooltipPlacement(columnsEpoch: number) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const observerRef = useRef<ResizeObserver | null>(null);
  const size = useRef<TooltipSize>({ height: 0, arrow: 0 });
  const [tooltip, setTooltip] = useState<TooltipState>({
    open: false,
    columnsEpoch,
    side: "top",
    align: "center",
    sideOffset: 0,
  });
  const readPlacement = useCallback(() => {
    const node = nodeRef.current;
    if (node) {
      const arrow =
        node.querySelector<HTMLElement>('[data-slot="tooltip-arrow"]') ??
        node.querySelector("svg")?.parentElement;
      size.current = {
        height: node.offsetHeight || size.current.height,
        arrow: arrow?.offsetHeight ?? size.current.arrow,
      };
    }
    return triggerRef.current ? measurePlacement(triggerRef.current, size.current) : null;
  }, []);
  const visible = tooltip.open && tooltip.columnsEpoch === columnsEpoch;
  const updatePlacement = useCallback(() => {
    if (!visible) return;
    const placement = readPlacement();
    if (placement)
      setTooltip((current) =>
        !current.open || samePlacement(current, placement) ? current : { ...current, ...placement },
      );
  }, [readPlacement, visible]);
  const contentRef = useCallback(
    (node: HTMLDivElement | null) => {
      if (nodeRef.current) observerRef.current?.unobserve(nodeRef.current);
      nodeRef.current = node;
      if (!node) return;
      observerRef.current?.observe(node);
      const placement = readPlacement();
      if (placement)
        setTooltip((current) =>
          !current.open || samePlacement(current, placement)
            ? current
            : { ...current, ...placement },
        );
    },
    [readPlacement],
  );
  useEffect(() => {
    if (!visible) return;
    const resize = new ResizeObserver(updatePlacement);
    observerRef.current = resize;
    const trigger = triggerRef.current;
    if (trigger) {
      resize.observe(trigger);
      const header = trigger
        .closest(".brand-scorecard-frame")
        ?.querySelector(".brand-scorecard-header");
      if (header) resize.observe(header);
    }
    if (nodeRef.current) resize.observe(nodeRef.current);
    window.addEventListener("resize", updatePlacement);
    window.addEventListener("scroll", updatePlacement, true);
    return () => {
      resize.disconnect();
      observerRef.current = null;
      window.removeEventListener("resize", updatePlacement);
      window.removeEventListener("scroll", updatePlacement, true);
    };
  }, [updatePlacement, visible]);
  const setOpen = useCallback(
    (open: boolean) => {
      const placement = open ? readPlacement() : null;
      setTooltip((current) => ({ ...current, ...placement, open, columnsEpoch }));
    },
    [columnsEpoch, readPlacement],
  );
  return { tooltip, setOpen, triggerRef, contentRef };
}
