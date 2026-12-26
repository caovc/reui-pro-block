import { useId, type ReactNode } from "react";
import { CircleHelp } from "lucide-react";
import { FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { slug, type Product, type ProductProps } from "./wizard-product-model";

export function Choice({
  label,
  id,
  value,
  items,
  onChange,
}: {
  label: string;
  id?: string;
  value: string;
  items: (string | { id: string; label: string })[];
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        id={id}
        aria-label={label}
        className="w-full min-w-0 [&_[data-slot=select-value]]:truncate"
      >
        <SelectValue placeholder="Choose…" />
      </SelectTrigger>
      <SelectContent className="max-w-[calc(100vw-2rem)]">
        {items.map((item) =>
          typeof item === "string" ? (
            <SelectItem key={item} value={item}>
              {item}
            </SelectItem>
          ) : (
            <SelectItem key={item.id} value={item.id}>
              {item.label}
            </SelectItem>
          ),
        )}
      </SelectContent>
    </Select>
  );
}

export function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-label={title} className="grid min-w-0 grid-cols-1 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold">{title}</h3>
        {action}
      </div>
      <div className="grid min-w-0 grid-cols-1 gap-4">{children}</div>
    </section>
  );
}

export function FieldLine({
  label,
  hint,
  children,
}: {
  label: string;
  hint: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="grid min-w-0 grid-cols-1 items-start gap-2 sm:grid-cols-[5fr_7fr] sm:gap-0">
      <div className="flex min-w-0 items-center gap-1.5 sm:min-h-8">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <Tooltip>
          <TooltipTrigger
            type="button"
            aria-label={label + " details"}
            className="inline-flex size-5 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
          >
            <CircleHelp className="size-3" />
          </TooltipTrigger>
          <TooltipContent className="max-w-52">{hint}</TooltipContent>
        </Tooltip>
      </div>
      <div className="min-w-0">{children(id)}</div>
    </div>
  );
}

type TextKey = { [K in keyof Product]: Product[K] extends string ? K : never }[keyof Product];
export function ProductField({
  product,
  update,
  name,
  label,
  hint,
  items,
}: { name: TextKey; label: string; hint: string; items?: string[] } & ProductProps) {
  const value = product[name];
  function change(next: string) {
    if (name === "name" && product.handle === slug(product.name))
      update({ name: next, handle: slug(next) });
    else update({ [name]: next });
  }
  return (
    <FieldLine label={label} hint={hint}>
      {(id) =>
        items ? (
          <Choice id={id} label={label} items={items} value={value} onChange={change} />
        ) : name === "description" || name === "alt" ? (
          <Textarea
            id={id}
            className={name === "alt" ? "min-h-20" : "min-h-24"}
            value={value}
            onChange={(event) => change(event.target.value)}
          />
        ) : (
          <Input
            id={id}
            value={value}
            inputMode={["price", "compare", "cost"].includes(name) ? "decimal" : undefined}
            onChange={(event) => change(event.target.value)}
          />
        )
      }
    </FieldLine>
  );
}

export function Identity(props: ProductProps) {
  return (
    <>
      <Section title="Product Identity">
        <ProductField
          {...props}
          name="name"
          label="Product name"
          hint="The name customers see on the storefront."
        />
        <ProductField
          {...props}
          name="handle"
          label="Handle"
          hint="The product’s URL segment. Edit to keep a custom address."
        />
        <ProductField
          {...props}
          name="status"
          label="Status"
          items={["Draft", "Active", "Archived"]}
          hint="Only active products are ready for publication."
        />
        <ProductField
          {...props}
          name="vendor"
          label="Vendor"
          hint="Brand or supplier of this item."
        />
        <ProductField
          {...props}
          name="kind"
          label="Product type"
          items={["Footwear", "Apparel", "Accessories", "Home"]}
          hint="A category for storefront navigation."
        />
        <ProductField
          {...props}
          name="collection"
          label="Collection"
          items={["Spring Essentials", "Year Round", "Outdoor", "Studio Basics"]}
          hint="Group products under a seasonal collection."
        />
        <ProductField
          {...props}
          name="description"
          label="Description"
          hint="Visible in the local product preview."
        />
      </Section>
      <Separator />
      <Section title="Fulfillment">
        <FieldLine label="Fulfillment mode" hint="Where this product ships from.">
          {(id) => (
            <RadioGroup
              id={id}
              aria-label="Fulfillment mode"
              value={props.product.fulfillment}
              onValueChange={(fulfillment) => props.update({ fulfillment })}
            >
              {[
                ["Warehouse stock", "Ship from your inventory."],
                ["Made to order", "Make each item after checkout."],
                ["Supplier fulfilled", "Send orders to a partner warehouse."],
              ].map(([name, description]) => (
                <label
                  key={name}
                  className={
                    "flex cursor-pointer items-start justify-between gap-3 rounded-lg border p-2.5 " +
                    (props.product.fulfillment === name
                      ? "border-primary/30 bg-muted/70"
                      : "hover:bg-muted/40")
                  }
                >
                  <span className="grid gap-0.5">
                    <span className="font-medium">{name}</span>
                    <span className="text-muted-foreground">{description}</span>
                  </span>
                  <RadioGroupItem aria-label={name} value={name} />
                </label>
              ))}
            </RadioGroup>
          )}
        </FieldLine>
      </Section>
    </>
  );
}

export function Pricing(props: ProductProps) {
  return (
    <>
      <Section title="Base Pricing">
        <ProductField
          {...props}
          name="price"
          label="Price"
          hint="Inherited by variants until you set a specific price."
        />
        <ProductField
          {...props}
          name="compare"
          label="Compare at"
          hint="Optional original price. Keep it at or above the selling price."
        />
        <ProductField {...props} name="cost" label="Cost" hint="Acquisition cost per unit." />
        <ProductField
          {...props}
          name="currency"
          label="Currency"
          items={["USD", "EUR", "GBP", "CAD"]}
          hint="Applies to every price without currency conversion."
        />
      </Section>
      <Separator />
      <Section title="Rules">
        <ProductField
          {...props}
          name="tax"
          label="Tax category"
          items={["Footwear", "Apparel", "Standard", "Exempt"]}
          hint="Tax classification for this listing."
        />
        <ProductField
          {...props}
          name="shipping"
          label="Shipping profile"
          items={["Standard footwear", "Small parcel", "Oversized", "Free shipping"]}
          hint="Package and shipping rules for the item."
        />
        {(
          [
            ["track", "Track inventory", "Use the stock quantity of each SKU."],
            ["continueSelling", "Continue selling", "Allow purchases at zero stock."],
            ["publish", "Publish online", "Include active items on the online store."],
          ] as const
        ).map(([key, label, hint]) => (
          <FieldLine key={key} label={label} hint={hint}>
            {(id) => (
              <Switch
                className="sm:mt-1.5"
                id={id}
                aria-label={label}
                checked={props.product[key]}
                onCheckedChange={(checked) => props.update({ [key]: checked })}
              />
            )}
          </FieldLine>
        ))}
      </Section>
    </>
  );
}
