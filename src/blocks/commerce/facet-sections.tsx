/** ReUI c-accordion-4 / c-accordion-7 compositions. Keenthemes, MIT.
 * See ../../components/reui/REUI-LICENSE.txt.
 */
import { Fragment } from "react";
import { X } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { FacetField } from "./facet-fields";
import { colors, priceLabel, sectionTitles, type Section } from "./facet-model";
import type { Facets } from "./facet-state";

function ActiveChips({
  state: { chips, update },
  className,
}: {
  state: Facets;
  className?: string;
}) {
  if (!chips.length) return null;
  return (
    <div
      role="group"
      aria-label="Active filters"
      className={cn("flex flex-wrap gap-1.5", className)}
    >
      {chips.map((chip) => (
        <Button
          key={chip.group + chip.label}
          aria-label={"Remove filter " + chip.label}
          size="sm"
          variant="outline"
          className="h-5.5 gap-1.5 rounded-full border-border bg-muted/50 px-2 text-xs font-medium shadow-none hover:bg-muted"
          onClick={(event) => {
            const button = event.currentTarget;
            const next =
              button.nextElementSibling ??
              button.previousElementSibling ??
              button.closest("[data-filter-panel]")?.querySelector("[data-filter-apply]");
            update(chip.remove);
            if (next instanceof HTMLElement) next.focus();
          }}
        >
          {chip.color && (
            <span
              className="size-2.5 rounded-full border border-border/60"
              style={{ backgroundColor: colors[chip.color] }}
            />
          )}
          {chip.label}
          <X className="size-3 text-muted-foreground" aria-hidden="true" />
        </Button>
      ))}
    </div>
  );
}

const coreGroups: Section[] = ["category", "price", "color", "size", "brand"];
const extendedGroups: Section[] = [
  "department",
  "category",
  "price",
  "color",
  "size",
  "material",
  "brand",
  "rating",
  "quick",
];

function SectionBody({ field, state }: { field: Section; state: Facets }) {
  const title = sectionTitles[field];
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm leading-5 font-semibold tracking-tight">{title}</h3>
        {field === "price" && (
          <span className="text-xs font-semibold tabular-nums">
            {priceLabel(state.draft.price, state.rangeSeparator)}
          </span>
        )}
      </div>
      <FacetField state={state} field={field} />
    </section>
  );
}

export function OpenSections({ state, sheet = false }: { state: Facets; sheet?: boolean }) {
  const fields = state.catalog === "core" ? coreGroups : extendedGroups;
  const divider = sheet ? (
    <Separator className="h-0 border-t border-dashed bg-transparent" />
  ) : (
    <Separator />
  );
  const chips = state.chips.length ? (
    <>
      <ActiveChips state={state} />
      {divider}
    </>
  ) : null;
  const chipsFirst = sheet || state.catalog === "core";
  return (
    <div className="flex min-w-0 flex-col gap-5">
      {chipsFirst && chips}
      {fields.map((field, index) => (
        <Fragment key={field}>
          {index > 0 && divider}
          {field === "category" && !chipsFirst && chips}
          <SectionBody field={field} state={state} />
        </Fragment>
      ))}
    </div>
  );
}

export function FoldableSections({ state, subtle = false }: { state: Facets; subtle?: boolean }) {
  return (
    <>
      {state.chips.length > 0 && (
        <>
          <ActiveChips state={state} className="px-5 py-4" />
          <Separator />
        </>
      )}
      <Accordion type="multiple" defaultValue={["category", "price"]}>
        {extendedGroups.map((field) => {
          const count = state.chips.filter((chip) => chip.group === field).length;
          return (
            <AccordionItem key={field} value={field} className="border-dashed border-border/70">
              <AccordionTrigger className="items-center gap-1.5 rounded-none px-5 py-3.5 text-sm leading-5 font-semibold tracking-tight hover:no-underline focus-visible:ring-inset">
                {sectionTitles[field]}
                {count > 0 && (
                  <Badge size="xs" radius="full" variant={subtle ? "secondary" : "default"}>
                    {count}
                  </Badge>
                )}
              </AccordionTrigger>
              <AccordionContent className="px-5 pb-4">
                <FacetField field={field} state={state} separatePrices />
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    </>
  );
}
