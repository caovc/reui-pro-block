import { useId, useState, type ComponentProps, type ReactNode, type RefObject } from "react";
import { CalendarDays } from "lucide-react";
import { CalendarSelect } from "@/components/reui/calendar-select";
import { TimePicker, TimePickerContent, TimePickerTrigger } from "@/components/reui/time-picker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NumericField, TinyAvatar } from "@/blocks/data/grid-advanced-shared";
import { golfDateLabel } from "./golf-robot-fleet-admin-model";
import type {
  GolfAdminBook,
  GolfAdminChange,
  GolfAdminProps,
} from "./golf-robot-fleet-admin-model";

export type GolfAdminRuntime = GolfAdminProps & {
  admin: GolfAdminBook;
  error: string;
  clearError: () => void;
  run: (action: () => GolfAdminChange) => boolean;
};
export function GolfAdminFrame({
  title,
  summary,
  badge,
  tabs,
  tab,
  onTabChange,
  children,
}: {
  title: string;
  summary: ReactNode;
  badge?: ReactNode;
  tabs: string[];
  tab: string;
  onTabChange: (tab: string) => void;
  children: ReactNode;
}) {
  return (
    <Tabs value={tab} onValueChange={onTabChange} className="golf-admin-page">
      <header className="golf-admin-page-heading">
        <div>
          <h1>{title}</h1>
          {badge}
          <p>{summary}</p>
        </div>
        <TabsList aria-label={`${title} sections`} className="golf-admin-page-tabs">
          {tabs.map((name) => (
            <TabsTrigger
              key={name}
              value={name}
              className="h-auto px-3 py-2 text-[14px] font-normal tracking-normal normal-case"
            >
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
      </header>
      <TabsContent value={tab} className="golf-admin-tab-content">
        {children}
      </TabsContent>
    </Tabs>
  );
}
export function GolfAdminPanel({
  title,
  actions,
  footer,
  className = "",
  hideHeading = false,
  children,
}: {
  title: string;
  actions?: ReactNode;
  footer?: ReactNode;
  className?: string;
  hideHeading?: boolean;
  children: ReactNode;
}) {
  return (
    <Frame
      variant="ghost"
      className={`golf-panel golf-admin-panel ${className}`}
      role="region"
      aria-label={title}
    >
      <FramePanel fit>
        {!hideHeading && (
          <header className="golf-admin-panel-heading">
            <h2>{title}</h2>
            {actions}
          </header>
        )}
        {children}
        {footer && <footer className="golf-admin-panel-footer">{footer}</footer>}
      </FramePanel>
    </Frame>
  );
}
export function GolfAdminButton({ className = "", ...props }: ComponentProps<typeof Button>) {
  return (
    <Button
      size="sm"
      variant="secondary"
      className={`golf-admin-button h-auto px-2 py-1 text-[12px] leading-4 font-normal tracking-normal normal-case ${className}`}
      {...props}
    />
  );
}
export function GolfAdminSelect({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="golf-admin-field">
      <span id={id}>{label}</span>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger
          aria-labelledby={id}
          className="h-auto w-full px-3 py-2 text-[13px] tracking-normal normal-case"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="golf-popup golf-admin-select">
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
export function GolfAdminNumber(props: ComponentProps<typeof NumericField>) {
  return (
    <div className="golf-admin-number golf-admin-field">
      <span>{props.label}</span>
      <NumericField {...props} />
    </div>
  );
}
export function GolfAdminPerson({
  name,
  note,
  children,
}: {
  name: string;
  note?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="golf-admin-person">
      <TinyAvatar name={name} photo={false} />
      <div>
        <strong>{name}</strong>
        {note && <small>{note}</small>}
      </div>
      {children}
    </div>
  );
}
export function GolfAdminDialog({
  title,
  description,
  open,
  onClose,
  opener,
  error,
  children,
}: {
  title: string;
  description: string;
  open: boolean;
  onClose: () => void;
  opener: RefObject<HTMLElement | null>;
  error?: string;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent
        className="golf-popup golf-admin-dialog"
        onCloseAutoFocus={(event) => {
          const origin = opener.current?.isConnected
            ? opener.current
            : document.querySelector<HTMLElement>('.golf-admin [role="tab"][aria-selected="true"]');
          if (origin) {
            event.preventDefault();
            origin.focus();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        {error && (
          <p className="golf-admin-error" role="alert">
            {error}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
export function GolfAdminTime({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  const time = `${String(Math.floor(value / 60) % 24).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
  return (
    <div className="golf-admin-field">
      <span id={id}>{label}</span>
      <TimePicker
        value={time}
        onValueChange={(next) => {
          if (next) {
            const [hour, minute] = next.split(":").map(Number);
            onChange(hour * 60 + minute);
          }
        }}
        hourCycle={12}
        minuteStep={1}
        aria-labelledby={id}
      >
        <TimePickerTrigger className="h-auto px-3 py-2 text-[13px] leading-4 tracking-normal normal-case" />
        <TimePickerContent className="golf-popup golf-admin-time-panel" />
      </TimePicker>
    </div>
  );
}
export function GolfAdminDate({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const date = new Date(value + "T12:00:00");
  return (
    <div className="golf-admin-field">
      <span>{label}</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <GolfAdminButton aria-label={label} className="golf-admin-date-trigger">
            <CalendarDays />
            {golfDateLabel(value)}
          </GolfAdminButton>
        </PopoverTrigger>
        <PopoverContent className="golf-popup golf-admin-calendar" align="start">
          <CalendarSelect
            mode="single"
            selected={date}
            defaultMonth={date}
            captionLayout="dropdown"
            portalClassName="golf-popup"
            onSelect={(selected) => {
              if (selected) {
                onChange(
                  `${selected.getFullYear()}-${String(selected.getMonth() + 1).padStart(2, "0")}-${String(selected.getDate()).padStart(2, "0")}`,
                );
                setOpen(false);
              }
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
