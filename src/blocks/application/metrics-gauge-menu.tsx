// Adapted from official free ReUI c-dropdown-menu-1, MIT (c) Keenthemes.
// https://reui.io/r/radix-nova/c-dropdown-menu-1.json
import { EllipsisVertical, type LucideIcon } from "lucide-react";
import { Fragment, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export type MetricAction = {
  name: string;
  icon?: LucideIcon;
  dialog?: boolean;
  separator?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  run: (trigger: HTMLButtonElement | null) => void;
};

export function MetricMenu({
  label,
  heading,
  items,
  className,
  contentClassName,
  triggerIcon: TriggerIcon = EllipsisVertical,
  triggerVariant = "ghost",
}: {
  label: string;
  heading?: string;
  items: readonly MetricAction[];
  className?: string;
  contentClassName?: string;
  triggerIcon?: LucideIcon;
  triggerVariant?: "ghost" | "outline";
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const dialog = useRef(false);
  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) dialog.current = false;
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          ref={trigger}
          type="button"
          size="icon-xs"
          variant={triggerVariant}
          aria-label={label}
          className={cn("shrink-0 text-muted-foreground", className)}
        >
          <TriggerIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        ref={content}
        align="end"
        className={cn("reui-reference max-w-[calc(100vw-2rem)]", contentClassName)}
        onCloseAutoFocus={(event) => {
          // Keep a subsequent button or popup focused when this menu finishes closing.
          const active = trigger.current?.ownerDocument.activeElement;
          if (
            dialog.current ||
            (active &&
              active !== active.ownerDocument.body &&
              active !== trigger.current &&
              !content.current?.contains(active))
          ) {
            event.preventDefault();
          }
        }}
      >
        <DropdownMenuGroup>
          {heading && <DropdownMenuLabel>{heading}</DropdownMenuLabel>}
          {items.map(
            ({ name, icon: Icon, dialog: opensDialog, run, separator, disabled, destructive }) => (
              <Fragment key={name}>
                {separator && <DropdownMenuSeparator />}
                <DropdownMenuItem
                  disabled={disabled}
                  variant={destructive ? "destructive" : "default"}
                  onSelect={() => {
                    dialog.current = !!opensDialog;
                    run(trigger.current);
                  }}
                >
                  {Icon && <Icon />}
                  {name}
                </DropdownMenuItem>
              </Fragment>
            ),
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
