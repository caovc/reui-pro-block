/** Free ReUI c-sheet-4 pinned header, scroll area and footer. Keenthemes, MIT.
 * See ../../components/reui/REUI-LICENSE.txt.
 */
import { useRef, useState } from "react";
import { Funnel, X } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { ClearFilters, FacetActions } from "./facet-layout";
import { FacetResults } from "./facet-results";
import { OpenSections } from "./facet-sections";
import { useFacets } from "./facet-state";

export default function SlideOutFilters({ block }: BlockProps) {
  const state = useFacets("extended", " − ");
  const [open, setOpen] = useState(true);
  const trigger = useRef<HTMLButtonElement>(null);
  const { chips, catalog, products, applied } = state;
  return (
    <div className="reui-reference min-h-svh p-5 min-[360px]:p-6">
      <h1 className="sr-only">{block.name}</h1>
      <Sheet
        open={open}
        onOpenChange={(next) => {
          if (!next) state.cancel();
          setOpen(next);
        }}
      >
        <div
          className={cn(
            "mx-auto flex w-full max-w-5xl items-center",
            applied ? "mb-5" : "min-h-90 justify-center",
          )}
        >
          <SheetTrigger asChild>
            <Button ref={trigger} variant="outline" size="lg">
              <Funnel data-icon="inline-start" aria-hidden="true" />
              Filters
              {chips.length > 0 && (
                <Badge variant="secondary" radius="full" size="sm" className="ml-1">
                  {chips.length}
                </Badge>
              )}
            </Button>
          </SheetTrigger>
        </div>
        <SheetContent
          data-filter-panel=""
          showCloseButton={false}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            trigger.current?.focus();
          }}
          className="reui-reference gap-0 overflow-hidden rounded-xl data-[side=right]:min-w-[min(17rem,100vw)]"
        >
          <SheetHeader className="flex-row items-center gap-4 px-5 py-4">
            <SheetTitle
              tabIndex={-1}
              className="flex-1 text-sm font-semibold tracking-tight outline-none"
            >
              Filters
            </SheetTitle>
            <SheetDescription className="sr-only">
              Refine the collection by department, price, color, size, material, brand, rating and
              availability.
            </SheetDescription>
            <ClearFilters state={state} />
            <SheetClose asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Close filters">
                <X aria-hidden="true" className="size-3" />
              </Button>
            </SheetClose>
          </SheetHeader>
          <Separator />
          <ScrollArea className="min-h-0 min-w-0 flex-1">
            <div className="p-5">
              <OpenSections state={state} sheet />
            </div>
          </ScrollArea>
          <Separator />
          <SheetFooter className="px-5 py-4">
            <FacetActions state={state} afterApply={() => setOpen(false)} />
          </SheetFooter>
        </SheetContent>
      </Sheet>
      <FacetResults catalog={catalog} products={products} applied={applied} />
    </div>
  );
}
