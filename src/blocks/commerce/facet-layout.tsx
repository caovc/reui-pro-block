import { useCallback, useLayoutEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { matchingProducts } from "./facet-model";
import { FacetResults } from "./facet-results";
import type { Facets } from "./facet-state";

export function ClearFilters({ state }: { state: Facets }) {
  if (!state.chips.length) return null;
  return (
    <Button
      variant="ghost"
      size="xs"
      className="px-0 text-xs text-muted-foreground hover:bg-transparent"
      onClick={(event) => {
        const heading = event.currentTarget.closest("[data-filter-panel]")?.querySelector("h2");
        state.reset();
        heading?.focus();
      }}
    >
      Clear all
    </Button>
  );
}

export function FilterHeader({ state }: { state: Facets }) {
  return (
    <div className="flex min-h-6 items-center justify-between gap-2">
      <h2 tabIndex={-1} className="text-base leading-6 font-semibold tracking-tight outline-none">
        Filters
      </h2>
      <ClearFilters state={state} />
    </div>
  );
}

export function FacetActions({ state, afterApply }: { state: Facets; afterApply?: () => void }) {
  const count = matchingProducts(state.products, state.draft).length;
  return (
    <div className="flex w-full items-center gap-2">
      <Button
        data-filter-apply=""
        size="sm"
        className="h-7 flex-1"
        onClick={() => {
          state.apply();
          afterApply?.();
        }}
      >
        Apply filters
      </Button>
      <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={state.reset}>
        Reset
      </Button>
      <span className="sr-only" role="status">
        {count} matching {count === 1 ? "product" : "products"}
      </span>
    </div>
  );
}

type PanelProps = { state: Facets; children: ReactNode; folded?: boolean };

export function FacetWorkspace({
  title,
  state,
  children,
  folded = false,
}: PanelProps & { title: string }) {
  const panel = useRef<HTMLElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const { catalog, products, applied, showResults, edit } = state;
  useLayoutEffect(() => {
    if (showResults) results.current?.querySelector("h2")?.focus();
  }, [showResults]);
  const back = useCallback(() => {
    edit();
    requestAnimationFrame(() =>
      panel.current?.querySelector<HTMLElement>("[data-filter-apply]")?.focus(),
    );
  }, [edit]);

  return (
    <div className="reui-reference min-h-svh px-4 py-6 min-[360px]:px-6">
      <h1 className="sr-only">{title}</h1>
      <aside
        ref={panel}
        hidden={showResults}
        data-filter-panel=""
        aria-label="Product filters"
        className={cn("mx-auto w-full", folded ? "max-w-xs" : "max-w-sm")}
      >
        {children}
      </aside>
      <div ref={results} hidden={!showResults}>
        <FacetResults catalog={catalog} products={products} applied={applied} edit={back} />
      </div>
    </div>
  );
}
