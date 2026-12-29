import type { BlockMeta } from "@/data/types";

const entries = {
  "filter-sidebar-1": "facet-card",
  "filter-sidebar-2": "facet-tray",
  "filter-sidebar-3": "facet-card",
  "filter-sidebar-4": "facet-tray",
  "filter-sidebar-5": "facet-sheet",
  "filter-sidebar-6": "facet-card",
  "filter-sidebar-7": "facet-tray",
} as const;
export type FacetModule = (typeof entries)[keyof typeof entries];

export function facetModule({ id }: BlockMeta) {
  return Object.hasOwn(entries, id) ? entries[id as keyof typeof entries] : undefined;
}
