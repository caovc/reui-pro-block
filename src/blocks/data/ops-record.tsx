import type { ReactNode } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

export function RecordSheet({
  title,
  description,
  returnTo,
  close,
  children,
  footer,
}: {
  title: string;
  description: string;
  returnTo: HTMLElement | null;
  close: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <SheetContent
        className="reui-reference gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
        onCloseAutoFocus={(event) => {
          if (returnTo?.isConnected) {
            event.preventDefault();
            returnTo.focus();
          }
        }}
      >
        <SheetHeader className="gap-1 border-b pe-12 sm:p-6 sm:pe-14">
          <SheetTitle className="wrap-anywhere">{title}</SheetTitle>
          <SheetDescription className="wrap-anywhere">{description}</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4 sm:p-6">
          {children}
        </div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t p-4 sm:px-6">
            {footer}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

export function RecordDetails({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="divide-y rounded-lg border px-3 text-sm">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5"
        >
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 text-end font-medium wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
