import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { Initials, type ReturnPoint } from "./members-controls";

export function DirectoryDetails({
  controls,
  title,
  description,
  member,
  children,
  actions,
  status,
}: {
  controls: ReturnPoint;
  title: string;
  description: string;
  member?: boolean;
  children: ReactNode;
  actions: ReactNode;
  status?: ReactNode;
}) {
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) controls.close();
      }}
    >
      <SheetContent
        showCloseButton={false}
        onCloseAutoFocus={controls.restore}
        className={cn(
          "reui-reference max-w-sm gap-0 data-[side=right]:w-full",
          member && "rounded-s-xl",
        )}
      >
        <SheetHeader className="shrink-0 gap-3 border-b py-3">
          <div className="flex items-center gap-2.5">
            {!member && <Initials name={title} className="size-9" />}
            <div className="min-w-0 flex-1">
              <SheetTitle className={cn("wrap-anywhere", member ? "font-semibold" : "text-sm")}>
                {title}
              </SheetTitle>
              <SheetDescription className={cn("text-xs wrap-anywhere", member && "sr-only")}>
                {description}
              </SheetDescription>
            </div>
            <SheetClose asChild>
              <Button variant="ghost" size="icon-sm" aria-label={member ? "Close sheet" : "Close"}>
                <X />
              </Button>
            </SheetClose>
          </div>
          {status}
        </SheetHeader>
        <ScrollArea className="min-h-0 min-w-0 flex-1">{children}</ScrollArea>
        <SheetFooter className="shrink-0 flex-row flex-wrap gap-2.5 border-t">
          {actions}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function DetailRows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-3">
      {rows.map(([label, value]) => (
        <div
          key={label}
          className="grid grid-cols-[minmax(5.5rem,1fr)_minmax(0,1.8fr)] items-start gap-2"
        >
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 text-end font-medium wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
