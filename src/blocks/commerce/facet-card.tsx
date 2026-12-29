import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { FacetActions, FacetWorkspace, FilterHeader } from "./facet-layout";
import { FoldableSections, OpenSections } from "./facet-sections";
import { useFacets } from "./facet-state";

export default function FacetCard({ block }: BlockProps) {
  const folded = block.id === "filter-sidebar-6";
  const catalog = block.id === "filter-sidebar-1" ? "core" : "extended";
  const state = useFacets(catalog, folded ? " − " : undefined);
  return (
    <FacetWorkspace title={block.name} state={state} folded={folded}>
      <Card className={cn("p-0", folded ? "gap-0" : "gap-5 p-5")}>
        <div className={folded ? "px-5 py-4" : undefined}>
          <FilterHeader state={state} />
        </div>
        <Separator />
        {folded ? <FoldableSections state={state} /> : <OpenSections state={state} />}
        <Separator />
        <div className={folded ? "px-5 py-4" : undefined}>
          <FacetActions state={state} />
        </div>
      </Card>
    </FacetWorkspace>
  );
}
