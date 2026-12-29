// Sticky header, scrollable body and anchored footer from free ReUI c-sheet-4.
// MIT © Keenthemes. Desktop detail views need a second column for the summary.
import { X } from "lucide-react";
import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetHeader,
  SheetFooter,
} from "@/components/ui/sheet";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";
import { cn } from "@/lib/utils";

import { DashboardDialog } from "../application/dash-shared";

type Dismiss = () => void;
const DispatchDetailContext = createContext<((onClose: Dismiss) => Dismiss) | null>(null);

// Radix registers a newly mounted dismissable layer after the first paint.
// An early Escape belongs to the detail even while its parent is still on top.
export function DispatchBoundary({
  children,
}: {
  children: (onEscapeKeyDown: (event: KeyboardEvent) => void) => ReactNode;
}) {
  const [{ register, onEscapeKeyDown }] = useState(() => {
    let dismiss: Dismiss | null = null;
    return {
      register(onClose: Dismiss) {
        dismiss = onClose;
        return () => {
          if (dismiss === onClose) dismiss = null;
        };
      },
      onEscapeKeyDown(event: KeyboardEvent) {
        if (!dismiss || event.defaultPrevented) return;
        event.preventDefault();
        dismiss();
      },
    };
  });
  return (
    <DispatchDetailContext.Provider value={register}>
      {children(onEscapeKeyDown)}
    </DispatchDetailContext.Provider>
  );
}

export function DispatchDetail(props: ComponentProps<typeof DashboardDialog>) {
  const register = useContext(DispatchDetailContext);
  const { onClose } = props;
  useLayoutEffect(() => register?.(onClose), [register, onClose]);
  return <DashboardDialog {...props} />;
}

export function DispatchSheet({
  trigger,
  title,
  description,
  label,
  footer,
  children,
}: {
  trigger: string;
  title: string;
  description: string;
  label: string;
  footer: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(true);
  const button = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  return (
    <section aria-label={label} className="reui-reference grid min-h-80 place-items-center p-4">
      <DispatchBoundary>
        {(onEscapeKeyDown) => (
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button ref={button} variant="outline">
                {trigger}
              </Button>
            </SheetTrigger>
            <SheetContent
              onEscapeKeyDown={onEscapeKeyDown}
              showCloseButton={false}
              className="reui-reference gap-0 data-[side=right]:max-[380px]:w-full data-[side=right]:sm:w-full data-[side=right]:sm:max-w-[64rem]"
              onOpenAutoFocus={(e) => {
                e.preventDefault();
                close.current?.focus();
              }}
              onCloseAutoFocus={(e) => {
                e.preventDefault();
                button.current?.focus();
              }}
            >
              <SheetHeader className="flex-row items-center justify-between border-b px-4 py-3 sm:px-6">
                <SheetTitle className="text-sm sm:text-base">{title}</SheetTitle>
                <SheetDescription className="sr-only">{description}</SheetDescription>
                <SheetClose asChild>
                  <Button ref={close} size="icon-sm" variant="ghost" aria-label="Close sheet">
                    <X />
                  </Button>
                </SheetClose>
              </SheetHeader>
              <div
                data-dispatch-body=""
                className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-3 sm:p-6"
              >
                {children}
              </div>
              <SheetFooter className="flex-row flex-wrap items-center justify-end gap-1 border-t p-3 max-sm:[&>button]:px-1.5 max-sm:[&>button]:text-xs max-sm:[&>button>svg]:hidden sm:gap-2 sm:px-6">
                {footer}
              </SheetFooter>
            </SheetContent>
          </Sheet>
        )}
      </DispatchBoundary>
    </section>
  );
}

export function DispatchFrame({
  title,
  actions,
  children,
  flush = false,
  className,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
  flush?: boolean;
  className?: string;
}) {
  return (
    <Frame
      spacing="sm"
      dense
      className={cn("min-w-0 shrink-0", className)}
      role="region"
      aria-label={title}
    >
      <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2 px-3 py-2">
        <FrameTitle>
          <h3>{title}</h3>
        </FrameTitle>
        {actions}
      </FrameHeader>
      <FramePanel className={cn("min-w-0 text-sm", flush ? "p-0" : "p-3.5")}>{children}</FramePanel>
    </Frame>
  );
}

export function DispatchFacts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="flex flex-wrap justify-between gap-x-4 gap-y-3">
      {items.map(([k, v]) => (
        <div className="min-w-0 space-y-1" key={k}>
          <dt className="text-xs text-muted-foreground">{k}</dt>
          <dd className="text-sm font-medium wrap-anywhere">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
