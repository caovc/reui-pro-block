// ReUI c-alert-dialog-1, controlled from a per-row menu. Explicitly return
// focus to that menu or its section's add button if the record was removed.
import type { RefObject } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function ExampleConfirmation({
  title,
  description,
  label,
  destructive = false,
  anchor,
  fallback,
  apply,
  close,
}: {
  title: string;
  description: string;
  label: string;
  destructive?: boolean;
  anchor: HTMLElement | null;
  fallback: RefObject<HTMLButtonElement | null>;
  apply: () => void;
  close: () => void;
}) {
  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <AlertDialogContent
        className="reui-reference"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const target = anchor?.isConnected ? anchor : fallback.current;
          target?.focus();
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="wrap-anywhere">{title}</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant={destructive ? "destructive" : "default"} onClick={apply}>
            {label}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
