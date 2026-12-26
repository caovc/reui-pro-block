import type { CardData, FieldSpec, StageSeed, Tone } from "./board-model";

export type BoardLayout =
  | "bugs"
  | "workflow"
  | "sales"
  | "roadmap"
  | "progress"
  | "support"
  | "renewals"
  | "release"
  | "recruiting"
  | "access";

export type BoardDefinition = {
  layout: BoardLayout;
  title: string;
  description?: string;
  create: string;
  noun: string;
  titleLabel: string;
  prefix: string;
  facet: string;
  stages: StageSeed[];
  fields: FieldSpec[];
  addStage?: string;
  validate?: (card: CardData) => { key: string; message: string } | null;
};

export const palette: Record<
  Tone,
  {
    dot: string;
    ink: string;
    wash: string;
    badge: string;
    indicator: string;
  }
> = {
  slate: {
    dot: "bg-zinc-400",
    ink: "text-muted-foreground",
    wash: "border-border bg-muted/35",
    badge: "bg-muted text-foreground",
    indicator: "[&_[data-slot=progress-indicator]]:bg-zinc-400",
  },
  amber: {
    dot: "bg-amber-500",
    ink: "text-amber-600 dark:text-amber-400",
    wash: "border-amber-300/60 bg-amber-400/5",
    badge: "bg-amber-400 text-amber-950",
    indicator: "[&_[data-slot=progress-indicator]]:bg-amber-500",
  },
  blue: {
    dot: "bg-sky-500",
    ink: "text-sky-600 dark:text-sky-400",
    wash: "border-sky-300/60 bg-sky-400/5",
    badge: "bg-sky-500 text-white",
    indicator: "[&_[data-slot=progress-indicator]]:bg-sky-500",
  },
  rose: {
    dot: "bg-rose-500",
    ink: "text-rose-600 dark:text-rose-400",
    wash: "border-rose-300/65 bg-rose-400/5",
    badge: "bg-rose-500 text-white",
    indicator: "[&_[data-slot=progress-indicator]]:bg-rose-500",
  },
  violet: {
    dot: "bg-violet-500",
    ink: "text-violet-600 dark:text-violet-400",
    wash: "border-violet-300/60 bg-violet-400/5",
    badge: "bg-violet-500 text-white",
    indicator: "[&_[data-slot=progress-indicator]]:bg-violet-500",
  },
  green: {
    dot: "bg-emerald-500",
    ink: "text-emerald-600 dark:text-emerald-400",
    wash: "border-emerald-300/60 bg-emerald-400/5",
    badge: "bg-emerald-600 text-white",
    indicator: "[&_[data-slot=progress-indicator]]:bg-emerald-500",
  },
  ink: {
    dot: "bg-foreground",
    ink: "text-foreground",
    wash: "border-foreground/20 bg-foreground/5",
    badge: "bg-foreground/10 text-foreground",
    indicator: "[&_[data-slot=progress-indicator]]:bg-foreground/50",
  },
};
