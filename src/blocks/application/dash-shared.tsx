import { Fragment, type ReactNode } from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// ReUI c-breadcrumb-1. Preview links go to real sections within this dashboard.
export function DashboardPath({
  links,
  current,
  className,
}: {
  links: { name: string; go: () => void }[];
  current?: string;
  className?: string;
}) {
  return (
    <Breadcrumb className={cn("min-w-0", className)}>
      <BreadcrumbList className="flex-nowrap">
        {links.map((link, index) => (
          <Fragment key={link.name}>
            <BreadcrumbItem className="hidden sm:inline-flex">
              <BreadcrumbLink asChild>
                <button
                  type="button"
                  className="rounded-sm focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={link.go}
                >
                  {link.name}
                </button>
              </BreadcrumbLink>
            </BreadcrumbItem>
            {(current || index < links.length - 1) && (
              <BreadcrumbSeparator className="hidden sm:block" />
            )}
          </Fragment>
        ))}
        {current && (
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbPage className="truncate">{current}</BreadcrumbPage>
          </BreadcrumbItem>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export function DashboardDialog({
  title,
  description,
  onClose,
  returnTo,
  children,
}: {
  title: string;
  description: string;
  onClose: () => void;
  returnTo?: HTMLElement | null;
  children: ReactNode;
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="reui-reference max-h-[90dvh] overflow-y-auto sm:max-w-md"
        onCloseAutoFocus={(event) => {
          if (returnTo?.isConnected) {
            event.preventDefault();
            returnTo.focus();
          }
        }}
      >
        <DialogHeader className="min-w-0 pe-6">
          <DialogTitle className="wrap-anywhere">{title}</DialogTitle>
          <DialogDescription className="wrap-anywhere">{description}</DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
