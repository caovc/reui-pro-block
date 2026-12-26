// Adapted from free ReUI c-calendar-24 and c-select-1. MIT (c) Keenthemes.
import { format, parseISO } from "date-fns";
import { CalendarDays, Info } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Field, FieldError, FieldLabel, FieldDescription } from "@/components/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

function Caption({ id, label, description }: { id: string; label: string; description?: string }) {
  const title = <FieldLabel htmlFor={id}>{label}</FieldLabel>;
  return description ? (
    <div className="space-y-1">
      {title}
      <FieldDescription>{description}</FieldDescription>
    </div>
  ) : (
    title
  );
}

const row = "min-w-0 sm:grid sm:grid-cols-[44%_1fr] sm:items-center sm:gap-x-6";

export function Hint({ name, detail }: { name: string; detail: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={name}
          className="size-5 shrink-0 text-muted-foreground"
        >
          <Info className="size-3" />
        </Button>
      </TooltipTrigger>
      <TooltipContent className="max-w-56">{detail}</TooltipContent>
    </Tooltip>
  );
}

export function DateChoice({
  label,
  description,
  value,
  change,
  error,
}: {
  label: string;
  description?: string;
  value: string;
  change: (day: string) => void;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const date = parseISO(value);
  return (
    <Field className={description ? row : undefined} data-invalid={Boolean(error)}>
      <Caption id={id} label={label} description={description} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            id={id}
            variant="outline"
            className="w-full justify-between font-normal"
            aria-label={"Choose " + label.toLowerCase()}
            aria-invalid={Boolean(error)}
          >
            {format(date, "MMM dd, yyyy")}
            <CalendarDays className="text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="reui-reference w-auto max-w-[calc(100vw-1rem)] p-0"
          aria-label={label + " calendar"}
        >
          <Calendar
            mode="single"
            required
            autoFocus
            selected={date}
            defaultMonth={date}
            onSelect={(next) => {
              change(format(next, "yyyy-MM-dd"));
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {error && <FieldError>{error}</FieldError>}
    </Field>
  );
}

export function Choice<T extends string>({
  label,
  description,
  value,
  options,
  change,
}: {
  label: string;
  description?: string;
  value: T;
  options: readonly T[];
  change: (next: T) => void;
}) {
  const id = useId();
  return (
    <Field className={description ? row : "min-w-0"}>
      <Caption id={id} label={label} description={description} />
      <Select
        value={value}
        onValueChange={(next) => {
          const choice = options.find((item) => item === next);
          if (choice) change(choice);
        }}
      >
        <SelectTrigger id={id} aria-label={label} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper" className="reui-reference">
          {options.map((item) => (
            <SelectItem key={item} value={item}>
              {item}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
