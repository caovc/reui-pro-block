import { useId, type ReactNode, type RefObject } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Badge } from "@/components/reui/badge";
import {
  NumberField,
  NumberFieldGroup,
  NumberFieldInput,
  NumberFieldDecrement,
  NumberFieldIncrement,
} from "@/components/reui/number-field";
import { CalendarSelect } from "@/components/reui/calendar-select";
import { TimePicker, TimePickerContent, TimePickerTrigger } from "@/components/reui/time-picker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GolfBeaconButton } from "./golf-robot-fleet-context";
import type { GolfBook } from "./golf-robot-fleet-model";
import type { GolfOperationsProps, GolfOperationsBook } from "./golf-robot-fleet-operations-model";
export type GolfOperationsRuntime = GolfOperationsProps & {
  operations: GolfOperationsBook;
  run: (action: () => GolfBook, notice: string) => boolean;
};
export function OpsFrame({
  title,
  summary,
  tabs,
  tab,
  onTabChange,
  children,
  aside,
}: {
  title: string;
  summary: ReactNode;
  tabs: string[];
  tab: string;
  onTabChange: (tab: string) => void;
  children: ReactNode;
  aside: ReactNode;
}) {
  return (
    <Tabs value={tab} onValueChange={onTabChange} className="golf-ops-layout">
      <header className="golf-ops-heading">
        <h1>{title}</h1>
        <p>{summary}</p>
      </header>
      <TabsList aria-label={`${title} sections`} className="golf-ops-tabs">
        {tabs.map((name) => (
          <TabsTrigger
            key={name}
            value={name}
            className="h-auto px-2 py-2 text-[14px] font-normal leading-5 tracking-normal normal-case"
          >
            {name}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent key={tab} value={tab} className="golf-ops-content">
        {children}
      </TabsContent>
      <aside className="golf-ops-aside">
        {aside}
        <GolfBeaconButton />
      </aside>
    </Tabs>
  );
}
export function OpsPanel({
  title,
  actions,
  children,
  className = "",
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Frame
      variant="ghost"
      className={`golf-panel golf-ops-panel ${className}`}
      role="region"
      aria-label={title}
    >
      <FramePanel fit>
        <header className="golf-ops-panel-heading">
          <h2>{title}</h2>
          {actions}
        </header>
        {children}
      </FramePanel>
    </Frame>
  );
}
export function OpsBadge({
  children,
  tone = "good",
}: {
  children: ReactNode;
  tone?: "good" | "bad" | "muted" | "late";
}) {
  return (
    <Badge variant="outline" className={`golf-ops-badge golf-ops-badge-${tone}`}>
      {children}
    </Badge>
  );
}
export function OpsMetric({
  value,
  label,
  detail,
}: {
  value: ReactNode;
  label: string;
  detail?: ReactNode;
}) {
  return (
    <div className="golf-ops-metric">
      <span>{label}</span>
      <strong>{value}</strong>
      {detail && <small>{detail}</small>}
    </div>
  );
}
export function OpsFilter({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="golf-ops-filter" aria-label={`${label}: ${value}`}>
          {label}: <strong>{value}</strong>
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="golf-popup">
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {options.map((option) => (
            <DropdownMenuRadioItem key={option} value={option}>
              {option}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
export function OpsChoices({
  label,
  options,
  value,
  onChange,
  counts,
  countNoun = "items",
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
  counts?: Record<string, number>;
  countNoun?: string;
}) {
  return (
    <div
      className="golf-ops-choices"
      role="group"
      aria-label={label}
      data-counted={counts ? "true" : undefined}
    >
      {options.map((option) => (
        <Button
          key={option}
          variant="ghost"
          className="h-auto min-w-0 rounded-full px-3 py-1.5 text-[12px] leading-4 tracking-normal normal-case"
          aria-pressed={value === option}
          aria-label={counts ? option : undefined}
          aria-description={
            counts && Object.hasOwn(counts, option)
              ? `${counts[option] ?? 0} ${countNoun}`
              : undefined
          }
          onClick={() => onChange(option)}
        >
          {option}
          {counts && Object.hasOwn(counts, option) && (
            <Badge
              variant="secondary"
              size="xs"
              radius="full"
              className="golf-ops-choice-count"
              aria-hidden="true"
            >
              {counts[option] ?? 0}
            </Badge>
          )}
        </Button>
      ))}
    </div>
  );
}
export function OpsSearch({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="golf-ops-search">
      <Search aria-hidden />
      <Input
        className="h-auto px-3 pl-9 text-[12px] leading-4 tracking-normal normal-case"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
export function OpsDialog({
  title,
  description,
  open,
  onClose,
  children,
  returnFocus,
}: {
  title: string;
  description: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  returnFocus?: RefObject<HTMLElement | null>;
}) {
  return (
    <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
      <DialogContent
        className="golf-dialog golf-ops-dialog"
        onCloseAutoFocus={(event) => {
          const opener = returnFocus?.current;
          if (opener?.isConnected) {
            event.preventDefault();
            opener.focus();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
export function OpsField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="golf-ops-field">
      <span>{label}</span>
      {children}
    </div>
  );
}
export function OpsInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div className="golf-ops-field">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
export function OpsSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="golf-ops-field">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id}>
          <SelectValue placeholder={`Choose ${label.toLowerCase()}`} />
        </SelectTrigger>
        <SelectContent className="golf-popup">
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
export function OpsNumber({
  label,
  value,
  onChange,
  min = 0,
  max = 100000,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  const id = useId();
  return (
    <div className="golf-ops-field">
      <Label htmlFor={id}>{label}</Label>
      <NumberField
        value={Number.isFinite(value) ? value : null}
        onValueChange={(value) => onChange(value ?? NaN)}
        min={min}
        max={max}
        step={step}
      >
        <NumberFieldGroup>
          <NumberFieldDecrement />
          <NumberFieldInput id={id} />
          <NumberFieldIncrement />
        </NumberFieldGroup>
      </NumberField>
    </div>
  );
}
export function OpsTime({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div className="golf-ops-field">
      <Label htmlFor={id}>{label}</Label>
      <TimePicker
        value={`${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`}
        onValueChange={(time) => {
          if (time) {
            const [hour, minute] = time.split(":").map(Number);
            onChange(hour * 60 + minute);
          }
        }}
        granularity="minute"
      >
        <TimePickerTrigger id={id} />
        <TimePickerContent className="golf-popup" />
      </TimePicker>
    </div>
  );
}
export function OpsDate({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <OpsField label={label}>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" aria-label={`${label}: ${value}`}>
            {value}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="golf-popup w-auto p-0">
          <CalendarSelect
            mode="single"
            selected={new Date(`${value}T12:00:00`)}
            onSelect={(date) => {
              if (date)
                onChange(
                  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
                );
            }}
          />
        </PopoverContent>
      </Popover>
    </OpsField>
  );
}
