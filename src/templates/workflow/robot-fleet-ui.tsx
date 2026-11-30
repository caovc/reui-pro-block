import { type ReactNode, useId, useState } from "react";
import { ArrowUpRight, Battery, Bot, Copy, Signal, Thermometer } from "lucide-react";
import { toast } from "sonner";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DomainRecordGrid, type DomainField } from "@/blocks/data/grid-advanced-model-grid";
import { MiniTrend } from "@/blocks/data/sparkline-primitives";
import {
  robotFleetDate,
  robotFleetTime,
  robotMissionLabels,
  robotStatusLabels,
  type FleetRobot,
  type RobotMissionStatus,
  type RobotStatus,
} from "./robot-fleet-model";
import "./robot-fleet-ui.css";

export type RobotHref = (path: string) => string;

export function RobotFleetMetric({
  label,
  value,
  icon,
  href,
  tone = "plain",
  trend,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  href: string;
  tone?: "plain" | "yellow" | "teal" | "pink" | "dark";
  trend: number[];
}) {
  return (
    <Frame dense className="robot-fleet-metric" data-tone={tone}>
      <FramePanel fit>
        <div className="robot-fleet-metric-head">
          <span>{icon}</span>
          <a href={href} aria-label={`Review ${label.toLowerCase()}`}>
            <ArrowUpRight />
          </a>
        </div>
        <h2>{label}</h2>
        <div className="robot-fleet-metric-foot">
          <strong>{value}</strong>
          <MiniTrend
            values={trend.length > 1 ? trend : [0, ...trend]}
            color="currentColor"
            bars
            label={`${label} trend`}
            height={35}
          />
        </div>
      </FramePanel>
    </Frame>
  );
}

export function RobotFleetSelect({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="robot-fleet-field">
      <span id={id}>{label}</span>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger aria-labelledby={id}>
          <SelectValue placeholder={`Choose ${label.toLowerCase()}`} />
        </SelectTrigger>
        <SelectContent className="reui-reference robot-fleet-menu">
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
export function RobotFleetPage({
  title,
  tab,
  tabs,
  onTabChange,
  children,
}: {
  title: string;
  tab: string;
  tabs: string[];
  onTabChange: (tab: string) => void;
  children: ReactNode;
}) {
  return (
    <section className="robot-fleet-page" aria-label={title}>
      <h1 className="sr-only">{title}</h1>
      <Tabs value={tab} onValueChange={onTabChange}>
        <TabsList aria-label={`${title} sections`} className="robot-fleet-page-tabs">
          {tabs.map((name) => (
            <TabsTrigger key={name} value={name}>
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="robot-fleet-page-surface">
          <TabsContent value={tab}>{children}</TabsContent>
        </div>
      </Tabs>
    </section>
  );
}

export function RobotFleetPanel({
  title,
  action,
  footer,
  children,
  className = "",
}: {
  title: string;
  action?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Frame dense role="region" aria-label={title} className={`robot-fleet-panel ${className}`}>
      <FramePanel fit>
        <div className="robot-fleet-panel-title">
          <h2>{title}</h2>
          {action}
        </div>
        <div className="robot-fleet-panel-body">{children}</div>
        {footer && <div className="robot-fleet-panel-footer">{footer}</div>}
      </FramePanel>
    </Frame>
  );
}

export function RobotFleetStatus({ status }: { status: RobotStatus | RobotMissionStatus }) {
  const label =
    robotStatusLabels[status as RobotStatus] ??
    robotMissionLabels[status as RobotMissionStatus] ??
    status;
  const positive = ["on-run", "active", "completed"].includes(status);
  const negative = ["fault", "failed", "offline"].includes(status);
  return (
    <Badge
      variant={
        positive
          ? "success-light"
          : negative
            ? "destructive-light"
            : status === "paused"
              ? "warning-light"
              : "secondary"
      }
      className="robot-fleet-status"
    >
      {label}
    </Badge>
  );
}

export function RobotFleetChoices({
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
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(next) => next && onChange(next)}
      aria-label={label}
      className="robot-fleet-choices"
    >
      {options.map((option) => (
        <ToggleGroupItem key={option} value={option}>
          {option}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

export function RobotFleetPortrait({ robot }: { robot: FleetRobot }) {
  const color =
    robot.status === "fault" || robot.status === "offline"
      ? "#ff5d84"
      : robot.status === "paused"
        ? "#ffbd00"
        : "#00bca8";
  return (
    <svg
      className="robot-fleet-portrait"
      viewBox="0 0 180 156"
      role="img"
      aria-label={`${robot.name}, ${robot.model}, ${robotStatusLabels[robot.status]}`}
    >
      <ellipse cx="88" cy="140" rx="68" ry="7" fill="var(--fleet-line, #e6e0e8)" opacity="0.35" />
      <path
        d="M41 58 L48 43 H119 L136 58"
        fill="var(--fleet-card, white)"
        stroke="var(--fleet-line, #e6e0e8)"
        strokeWidth="2"
      />
      <rect
        x="35"
        y="58"
        width="107"
        height="66"
        rx="18"
        fill="var(--fleet-card, white)"
        stroke="var(--fleet-line, #e6e0e8)"
        strokeWidth="2"
      />
      <rect x="48" y="72" width="48" height="26" rx="8" fill="#f1edf5" />
      <rect x="56" y="79" width="29" height="11" rx="4" fill="#6a5d72" opacity="0.65" />
      <circle cx="122" cy="83" r="8" fill="#443b4d" />
      <circle cx="124" cy="81" r="3" fill="#d4ede9" />
      <path d="M50 108H126" stroke="var(--fleet-line, #e6e0e8)" strokeWidth="2" />
      <rect x="103" y="36" width="18" height="9" rx="4" fill="#5b4e60" />
      <path d="M48 43V18" stroke="#a399aa" strokeWidth="2" />
      <path d="M48 17L73 24L48 31Z" fill={color} />
      <circle cx="55" cy="125" r="15" fill="#5b4e60" />
      <circle cx="55" cy="125" r="6" fill="#d4cdd8" />
      <circle cx="121" cy="125" r="15" fill="#5b4e60" />
      <circle cx="121" cy="125" r="6" fill="#d4cdd8" />
      <path d="M71 118H105" stroke="#a399aa" strokeWidth="3" />
      <rect x="100" y="101" width="10" height="4" rx="1" fill={color} />
      <rect x="112" y="101" width="10" height="4" rx="1" fill={color} />
      <text x="73" y="111" textAnchor="middle" fontSize="7" fontWeight="600" fill="#a399aa">
        BRICKLANE
      </text>
    </svg>
  );
}

export function RobotFleetReadout({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="robot-fleet-readout">
      <span>
        {icon}
        {label}
      </span>
      <strong>{value}</strong>
    </div>
  );
}

export function RobotFleetRobotFacts({ robot }: { robot: FleetRobot }) {
  return (
    <div className="robot-fleet-robot-facts">
      <RobotFleetReadout
        icon={<Battery />}
        label="Battery"
        value={`${Math.round(robot.batteryBps / 100)}%`}
      />
      <RobotFleetReadout icon={<Thermometer />} label="Motor" value={`${robot.motorF}°F`} />
      <RobotFleetReadout
        icon={<Signal />}
        label="Signal"
        value={`${Math.round(robot.signalBps / 100)}%`}
      />
    </div>
  );
}

export function RobotFleetDetail({
  title,
  record,
  section,
  sections,
  onSectionChange,
  closeHref,
  children,
}: {
  title: string;
  record: string;
  section: string;
  sections: string[];
  onSectionChange: (section: string) => void;
  closeHref: string;
  children: ReactNode;
}) {
  return (
    <section className="robot-fleet-detail">
      <h1 className="sr-only">
        {title} {record}
      </h1>
      <header className="robot-fleet-detail-header">
        <div>
          <span>{title}</span>
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Copy ${record}`}
            onClick={() =>
              navigator.clipboard.writeText(record).then(
                () => toast.success(`${record} copied`),
                () => toast.error("The record reference could not be copied"),
              )
            }
          >
            {record}
            <Copy />
          </Button>
        </div>
        <RobotFleetChoices
          label={`${title} sections`}
          value={section}
          options={sections}
          onChange={onSectionChange}
        />
        <a
          className="robot-fleet-close"
          href={closeHref}
          aria-label={`Back to ${title === "Robot" ? "robots" : title === "Role" ? "team" : "missions"}`}
        >
          ×
        </a>
      </header>
      <div className="robot-fleet-detail-surface">{children}</div>
    </section>
  );
}

export function RobotFleetRecordGrid<T extends { id: string }>({
  title,
  rows,
  fields,
  search = "",
  pageSize = 15,
}: {
  title: string;
  rows: T[];
  fields: DomainField<T>[];
  search?: string;
  pageSize?: number;
}) {
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize });
  const needle = search.trim().toLowerCase();
  const filtered = needle
    ? rows.filter((row) =>
        fields.some((field) =>
          String(field.value(row) ?? "")
            .toLowerCase()
            .includes(needle),
        ),
      )
    : rows;
  return (
    <div className="robot-fleet-native-grid" role="region" aria-label={title}>
      <DomainRecordGrid
        data={filtered}
        fields={fields}
        getRowId={(row) => row.id}
        pagination={pagination}
        onPaginationChange={setPagination}
        paginationControls={{ noun: "records", sizes: [10, 15, 25, 50] }}
        layout={{ rowBorder: true, width: "auto" }}
      />
    </div>
  );
}

export function RobotFleetEmpty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="robot-fleet-empty">
      <Bot />
      <h2>{title}</h2>
      {children}
    </div>
  );
}

export function RobotFleetLink({
  href,
  children,
  label,
}: {
  href: string;
  children: ReactNode;
  label?: string;
}) {
  return (
    <a href={href} className="robot-fleet-text-link" aria-label={label}>
      {children}
      <ArrowUpRight />
    </a>
  );
}

export function RobotFleetDateLabel({ value }: { value: string }) {
  return (
    <span className="robot-fleet-date-label">
      {robotFleetTime(value)}
      <small>{robotFleetDate(value)}</small>
    </span>
  );
}
