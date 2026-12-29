import { Frame, FrameFooter, FrameHeader, FramePanel } from "@/components/reui/frame";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { FacetActions, FacetWorkspace, FilterHeader } from "./facet-layout";
import { FoldableSections, OpenSections } from "./facet-sections";
import { useFacets } from "./facet-state";

export default function FacetTray({ block }: BlockProps) {
  const folded = block.id === "filter-sidebar-7";
  const catalog = block.id === "filter-sidebar-2" ? "core" : "extended";
  const state = useFacets(catalog, folded ? " − " : catalog === "core" ? undefined : "-");
  return (
    <FacetWorkspace title={block.name} state={state} folded={folded}>
      <Frame className="text-sm">
        <FrameHeader className={cn("px-4 py-2", folded && "py-2.5")}>
          <FilterHeader state={state} />
        </FrameHeader>
        <FramePanel className={folded ? "overflow-hidden p-0" : "p-5"}>
          {folded ? <FoldableSections state={state} subtle /> : <OpenSections state={state} />}
        </FramePanel>
        <FrameFooter className="px-4 py-2">
          <FacetActions state={state} />
        </FrameFooter>
      </Frame>
    </FacetWorkspace>
  );
}
