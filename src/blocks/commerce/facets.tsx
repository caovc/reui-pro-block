import type { ComponentType } from "react";
import type { BlockProps } from "@/data/types";
import { facetModule, type FacetModule } from "./facets-entries";
import FacetCard from "./facet-card";
import FacetTray from "./facet-tray";
import FacetSheet from "./facet-sheet";

const views = {
  "facet-card": FacetCard,
  "facet-tray": FacetTray,
  "facet-sheet": FacetSheet,
} satisfies Record<FacetModule, ComponentType<BlockProps>>;

export default function FilterSidebar({ block }: BlockProps) {
  const name = facetModule(block);
  if (!name) throw new Error("Unknown filter sidebar " + block.id);
  const View = views[name];
  return (
    <div data-facet={block.id}>
      <View key={block.id} block={block} />
    </div>
  );
}
