import { Check } from "lucide-react";
import { IconTile } from "@/components/reui/icon-tile";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockProps } from "@/data/types";
import { CapabilityLabel, ComparisonIntro, ManualCost } from "./explainer-capabilities";
import { capabilities } from "./explainer-comparison-data";
import "./explainer-matrix.css";

// Keep c-table-1 as a semantic table at every width. The highlighted track
// sits behind its cells so each pair stays aligned when a note expands.
export default function WorkflowMatrix({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="reui-reference @container px-4 py-12">
      <ComparisonIntro />
      <TooltipProvider>
        <div className="explainer-matrix mx-auto max-w-7xl">
          <Table aria-label="Workflow features" className="table-fixed">
            <colgroup>
              <col className="w-[36%] @3xl:w-[40%]" />
              <col className="w-[24%] @3xl:w-[25%]" />
              <col />
            </colgroup>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead scope="col" className="text-center @3xl:text-left">
                  Workflow Features
                </TableHead>
                <TableHead scope="col" className="text-center">
                  Bricklane Approach
                </TableHead>
                <TableHead scope="col" className="text-center @3xl:text-left">
                  Prompt-Only Approach
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {capabilities.map((feature) => (
                <TableRow key={feature.name} className="hover:bg-transparent">
                  <TableHead scope="row">
                    <CapabilityLabel feature={feature} />
                  </TableHead>
                  <TableCell className="text-center">
                    <IconTile
                      variant="frame"
                      size="sm"
                      className="border-black/10 bg-black/10 text-amber-300 after:border-white/10 after:bg-emerald-800"
                      aria-hidden="true"
                    >
                      <Check />
                    </IconTile>
                    <span className="sr-only">Included</span>
                  </TableCell>
                  <TableCell>
                    <ManualCost>{feature.manual}</ManualCost>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TooltipProvider>
    </section>
  );
}
