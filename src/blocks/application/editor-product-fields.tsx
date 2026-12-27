// Free ReUI c-switch-1 and c-select-8 with the product's visibility marker.
// MIT (c) Keenthemes.
import { useId } from "react";
import { Badge } from "@/components/reui/badge";
import { Box } from "lucide-react";
import { Field, FieldContent, FieldDescription, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { statuses, type Listing } from "./editor-product-model";

function VisibilityDot({ value }: { value: string }) {
  return (
    <span
      className={cn(
        "size-1.5 shrink-0 rounded-full",
        value === "Draft"
          ? "bg-amber-500"
          : value === "Active"
            ? "bg-emerald-500"
            : "bg-muted-foreground",
      )}
    />
  );
}

export function StatusMark({ value }: { value: string }) {
  return (
    <Badge
      variant={
        value === "Draft" ? "warning-light" : value === "Active" ? "success-light" : "secondary"
      }
    >
      <Box />
      {value}
    </Badge>
  );
}

export function VisibilityChoice({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label="Status" id={id} className="w-full min-w-0">
        <SelectValue>
          <VisibilityDot value={value} />
          {value}
        </SelectValue>
      </SelectTrigger>
      <SelectContent position="popper" className="reui-reference">
        <SelectGroup>
          {statuses.map((status) => (
            <SelectItem value={status} key={status}>
              <VisibilityDot value={status} />
              {status}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export function CommerceRules({
  draft,
  update,
}: {
  draft: Listing;
  update: (change: Partial<Listing>) => void;
}) {
  const id = useId();
  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
      {(
        [
          ["track", "Track Inventory", "Reserve stock at checkout."],
          ["tax", "Charge Tax", "Use local tax rules."],
        ] as const
      ).map(([key, title, description]) => (
        <Field key={key} orientation="horizontal" className="min-w-0 items-start gap-2">
          <Switch
            id={id + key}
            aria-label={title}
            checked={draft[key]}
            onCheckedChange={(value) => update({ [key]: value })}
          />
          <FieldContent className="min-w-0 gap-0.5">
            <FieldLabel htmlFor={id + key}>{title}</FieldLabel>
            <FieldDescription>{description}</FieldDescription>
          </FieldContent>
        </Field>
      ))}
    </div>
  );
}
