/**
 * Controlled adaptations of free ReUI c-checkbox-1, c-slider-5/6, c-toggle-group-5,
 * c-radio-group-1, c-rating-5 and c-switch-6. Keenthemes, MIT.
 * See ../../components/reui/REUI-LICENSE.txt.
 */
import { useId } from "react";
import { Check } from "lucide-react";
import { Rating } from "@/components/reui/rating";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import {
  brands,
  categories,
  colors,
  departments,
  materials,
  optionCounts,
  priceLimit,
  sizes,
  toggleOption,
  type CheckList,
  type Section,
} from "./facet-model";
import type { Facets } from "./facet-state";

function Choices({ state, field }: { state: Facets; field: CheckList }) {
  const id = useId();
  const { catalog, products, draft, update } = state;
  const options = { category: categories[catalog], brand: brands, material: materials }[field];
  const counts = optionCounts(products, draft, field);
  return (
    <ul className="flex flex-col gap-2.5">
      {options.map((option, index) => (
        <li key={option}>
          <Field orientation="horizontal" className="gap-2.5">
            <Checkbox
              id={id + index}
              checked={draft[field].includes(option)}
              onCheckedChange={() => update({ [field]: toggleOption(draft[field], option) })}
            />
            <FieldLabel
              htmlFor={id + index}
              className="cursor-pointer justify-between text-sm leading-5 font-normal"
            >
              {option}
              <span className="text-muted-foreground tabular-nums">{counts.get(option) ?? 0}</span>
            </FieldLabel>
          </Field>
        </li>
      ))}
    </ul>
  );
}

function Swatches({ state: { draft, update } }: { state: Facets }) {
  return (
    <ul aria-label="Color swatches" className="flex flex-wrap gap-3">
      {Object.entries(colors).map(([name, tone]) => {
        const active = draft.color.includes(name);
        return (
          <li key={name}>
            <Button
              aria-label={name}
              title={name}
              size="icon-sm"
              variant="outline"
              aria-pressed={active}
              style={{ backgroundColor: tone }}
              className={cn(
                "size-7 rounded-full border border-border p-0 shadow-none",
                active && "ring-2 ring-foreground ring-offset-2 ring-offset-background",
                name === "Ivory" || name === "Beige" ? "text-black" : "text-white",
                "hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring motion-reduce:transition-none",
              )}
              onClick={() => update({ color: toggleOption(draft.color, name) })}
            >
              {active && <Check aria-hidden="true" className="size-3" />}
            </Button>
          </li>
        );
      })}
    </ul>
  );
}

function RatingPicker({ state: { draft, update } }: { state: Facets }) {
  const id = useId();
  return (
    <RadioGroup
      aria-label="Minimum rating"
      value={draft.rating ? String(draft.rating) : ""}
      onValueChange={(next) => update({ rating: Number(next) })}
    >
      {[4, 3, 2].map((value) => (
        <Field key={value} orientation="horizontal" className="gap-2.5">
          <RadioGroupItem value={String(value)} id={id + value} className="after:-inset-y-1" />
          <FieldLabel
            htmlFor={id + value}
            className="cursor-pointer text-xs leading-4 font-normal text-muted-foreground"
          >
            <Rating rating={value} size="sm" aria-hidden="true" className="gap-0" />
            {value} &amp; up
          </FieldLabel>
        </Field>
      ))}
    </RadioGroup>
  );
}

function QuickFilters({ state: { draft, update } }: { state: Facets }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-3">
      {(["inStock", "onSale"] as const).map((key) => (
        <Field key={key} orientation="horizontal" className="justify-between">
          <FieldLabel htmlFor={id + key} className="cursor-pointer text-sm leading-5 font-normal">
            {key === "inStock" ? "In stock only" : "On sale"}
          </FieldLabel>
          <Switch
            size="sm"
            id={id + key}
            checked={draft[key]}
            onCheckedChange={(checked) => update({ [key]: checked })}
          />
        </Field>
      ))}
    </div>
  );
}

export function FacetField({
  field,
  state,
  separatePrices = false,
}: {
  field: Section;
  state: Facets;
  separatePrices?: boolean;
}) {
  const { draft, update } = state;
  switch (field) {
    case "department":
      return (
        <div role="group" aria-label="Department" className="flex flex-wrap gap-1.5">
          {departments.map((value) => {
            const active = value === draft.department;
            return (
              <Button
                key={value}
                size="sm"
                variant={active ? "default" : "outline"}
                className={cn(
                  "h-6.5 rounded-full px-3 text-xs shadow-none",
                  !active && "text-muted-foreground",
                )}
                aria-pressed={active}
                onClick={() => update({ department: value })}
              >
                {value}
              </Button>
            );
          })}
        </div>
      );
    case "category":
    case "brand":
    case "material":
      return <Choices state={state} field={field} />;
    case "price":
      return (
        <div role="group" aria-label="Price range" className="flex flex-col gap-3">
          {separatePrices && (
            <div className="flex justify-between text-xs font-semibold tabular-nums">
              <span>${draft.price[0]}</span>
              <span>${draft.price[1]}</span>
            </div>
          )}
          <Slider
            value={draft.price}
            thumbLabels={["Minimum price", "Maximum price"]}
            min={0}
            max={priceLimit}
            step={5}
            onValueChange={([min, max]) => update({ price: [min, max] })}
          />
        </div>
      );
    case "color":
      return <Swatches state={state} />;
    case "size":
      return (
        <ToggleGroup
          type="multiple"
          aria-label="Size"
          value={draft.size}
          onValueChange={(size) => update({ size })}
          size="sm"
          variant="outline"
          className="w-full flex-wrap justify-start gap-1.5"
        >
          {sizes.map((size) => (
            <ToggleGroupItem
              key={size}
              value={size}
              className="h-7 w-12 text-xs shadow-none aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground data-[state=on]:bg-primary"
            >
              {size}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      );
    case "rating":
      return <RatingPicker state={state} />;
    case "quick":
      return <QuickFilters state={state} />;
  }
}
