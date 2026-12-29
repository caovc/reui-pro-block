import { useCallback, useMemo, useState } from "react";
import {
  clearFacets,
  filterChips,
  sampleFacets,
  type Catalog,
  type FacetDraft,
} from "./facet-model";
import { localAssortment } from "./facet-stock";

export function useFacets(catalog: Catalog, joiner = " - ") {
  const products = useMemo(() => localAssortment(catalog), [catalog]);
  const [draft, setDraft] = useState(() => sampleFacets(catalog));
  const [applied, setApplied] = useState<FacetDraft | null>(null);
  const [showResults, setShowResults] = useState(false);
  const edit = useCallback(() => setShowResults(false), []);
  return {
    catalog,
    products,
    draft,
    applied,
    showResults,
    chips: filterChips(draft, catalog, joiner),
    rangeSeparator: joiner === "-" ? " - " : joiner,
    update: (patch: Partial<FacetDraft>) => setDraft((previous) => ({ ...previous, ...patch })),
    reset: () => setDraft(clearFacets()),
    apply: () => {
      setApplied(draft);
      setShowResults(true);
    },
    edit,
    cancel: () => {
      if (applied) setDraft(applied);
    },
  };
}

export type Facets = ReturnType<typeof useFacets>;
