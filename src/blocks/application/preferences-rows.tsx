// Free ReUI c-frame-1, c-item-1 and c-switch-1, MIT (c) Keenthemes.
// Keep the built-in item grouping and title hierarchy for all preference types.
import { type ReactNode, useId } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Frame,
  FrameHeader,
  FrameTitle,
  FrameDescription,
  FramePanel,
} from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

export function PreferencePage({
  title,
  description,
  children,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="reui-reference min-h-svh px-4 py-4 text-sm sm:p-12">
      <div className="mx-auto flex max-w-2xl flex-col gap-5">
        {title && (
          <header className="space-y-0.5">
            <h1 className="text-xl font-semibold">{title}</h1>
            <p className="text-muted-foreground">{description}</p>
          </header>
        )}
        {children}
      </div>
    </div>
  );
}

export function PreferenceGroup({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Frame role="region" aria-label={title} className="min-w-0">
      <FrameHeader className="py-2">
        <FrameTitle>{title}</FrameTitle>
        {description && <FrameDescription>{description}</FrameDescription>}
      </FrameHeader>
      <FramePanel className="p-0">
        <ItemGroup className="gap-0 divide-y">{children}</ItemGroup>
      </FramePanel>
      {footer}
    </Frame>
  );
}

interface RowProps {
  title: string;
  description: ReactNode;
  icon?: LucideIcon;
  badge?: ReactNode;
  children: ReactNode;
  stacked?: boolean;
  compact?: boolean;
  className?: string;
}

export function PreferenceRow({
  title,
  description,
  icon: Icon,
  badge,
  children,
  stacked,
  compact,
  className,
}: RowProps) {
  return (
    <Item
      className={cn(
        "flex-nowrap gap-2.5 rounded-none border-0 px-4 py-3 max-[350px]:px-3",
        compact && "max-[376px]:grid max-[376px]:grid-cols-[auto_1fr] max-[376px]:items-center",
        stacked && "max-sm:grid max-sm:grid-cols-[auto_1fr] max-sm:items-center",
        className,
      )}
    >
      {Icon && (
        <IconTile
          variant="elevated"
          className="size-10 shrink-0 text-muted-foreground max-[350px]:size-8"
        >
          <Icon className="size-4" aria-hidden="true" />
        </IconTile>
      )}
      <ItemContent className="min-w-0 gap-0.5">
        <ItemTitle className="w-full min-w-0 line-clamp-none flex-wrap gap-x-2 gap-y-1 leading-5">
          <span className="min-w-0 wrap-anywhere">{title}</span>
          {badge}
        </ItemTitle>
        {typeof description === "string" ? (
          <ItemDescription className="line-clamp-none leading-5 wrap-anywhere">
            {description}
          </ItemDescription>
        ) : (
          description
        )}
      </ItemContent>
      <div
        className={cn(
          "flex max-w-[52%] shrink-0 flex-wrap justify-end gap-2",
          compact && "max-[376px]:col-start-2 max-[376px]:max-w-full max-[376px]:justify-start",
          stacked && "max-sm:col-start-2 max-sm:max-w-full max-sm:justify-start",
        )}
      >
        {children}
      </div>
    </Item>
  );
}

export function PreferenceSwitch({
  value,
  change,
  ...props
}: Omit<RowProps, "children" | "stacked" | "compact"> & {
  value: boolean;
  change: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <PreferenceRow
      {...props}
      description={
        <ItemDescription id={id} className="line-clamp-none leading-5 wrap-anywhere">
          {props.description}
        </ItemDescription>
      }
    >
      <Switch
        aria-label={props.title}
        aria-describedby={id}
        checked={value}
        onCheckedChange={change}
      />
    </PreferenceRow>
  );
}
