import { useRef, type ReactNode, type ComponentProps } from "react";
import { Ellipsis, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { CodeBlockCopyButton } from "@/components/reui/code-block/code-block";
import { Badge } from "@/components/reui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { Person } from "./members-people-model";

export function Initials({
  name,
  size,
  className,
}: {
  name: string;
  size?: ComponentProps<typeof Avatar>["size"];
  className?: string;
}) {
  return (
    <Avatar aria-hidden size={size} className={className}>
      <AvatarFallback className="font-normal">
        {name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((part) => part[0])
          .join("")
          .toUpperCase()}
      </AvatarFallback>
    </Avatar>
  );
}

export function DirectoryStatus({ children, color }: { children: ReactNode; color: string }) {
  return (
    <Badge variant="outline">
      <span className={cn("size-1.5 rounded-full", color)} />
      {children}
    </Badge>
  );
}

export function DirectoryName({
  person,
  view,
  id,
}: {
  person: Person;
  view: (from: HTMLElement) => void;
  id: string;
}) {
  return (
    <Button
      id={id}
      variant="link"
      aria-label={"View " + person.name}
      onClick={(event) => {
        event.stopPropagation();
        view(event.currentTarget);
      }}
      className="flex h-auto w-full min-w-0 justify-start gap-2 p-0 text-start text-sm text-foreground hover:no-underline"
    >
      <Initials name={person.name} />
      <span className="min-w-0">
        <span className="block truncate leading-5">{person.name}</span>
        <span className="block truncate text-xs leading-4 font-normal text-muted-foreground">
          {person.email}
        </span>
      </span>
    </Button>
  );
}

export type ReturnPoint = { close: () => void; restore: (event: Event) => void };
export type PeopleAction = {
  copy?: string;
  label: string;
  icon: LucideIcon;
  destructive?: boolean;
  disabled?: boolean;
  opensPanel?: boolean;
  run: (from: HTMLButtonElement | null) => void;
};
export function PeopleMenu({ label, actions }: { label: string; actions: PeopleAction[] }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const opening = useRef(false);
  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) opening.current = false;
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          ref={trigger}
          size="icon-sm"
          variant="ghost"
          aria-label={label}
          onClick={(event) => event.stopPropagation()}
        >
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="reui-reference min-w-40"
        onCloseAutoFocus={(event) => {
          if (opening.current) event.preventDefault();
        }}
      >
        {actions.map(
          ({ label, icon: Icon, opensPanel, disabled, destructive, run, copy }, index) =>
            copy ? (
              <CodeBlockCopyButton
                key={label}
                position="inline"
                asChild
                size="default"
                className="h-auto w-full justify-start font-normal"
                labels={{ copy: label }}
                value={copy}
                onCopy={() => toast.success("Email copied.")}
                onClickCapture={() => {
                  if (!navigator.clipboard?.writeText) {
                    opening.current = true;
                    run(trigger.current);
                  }
                }}
                onCopyError={() => {
                  opening.current = true;
                  run(trigger.current);
                }}
              >
                <DropdownMenuItem>
                  <Icon />
                  {label}
                </DropdownMenuItem>
              </CodeBlockCopyButton>
            ) : (
              <div key={label}>
                {destructive && !actions[index - 1]?.destructive && <DropdownMenuSeparator />}
                <DropdownMenuItem
                  disabled={disabled}
                  variant={destructive ? "destructive" : "default"}
                  onSelect={() => {
                    opening.current = !!opensPanel;
                    run(trigger.current);
                  }}
                >
                  <Icon />
                  {label}
                </DropdownMenuItem>
              </div>
            ),
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// Compose the existing free c-alert-dialog-1 confirmation with a stable
// return point for row actions that may have removed their own trigger.
export function ConfirmPeople({
  controls,
  title,
  description,
  accept,
  onAccept,
  destructive = true,
}: {
  controls: ReturnPoint;
  title: string;
  description: string;
  accept: string;
  onAccept: () => void;
  destructive?: boolean;
}) {
  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open) controls.close();
      }}
    >
      <AlertDialogContent
        className="reui-reference max-h-[90dvh] overflow-y-auto wrap-anywhere"
        onCloseAutoFocus={controls.restore}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant={destructive ? "destructive" : "default"} onClick={onAccept}>
            {accept}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function PeopleForm({
  controls,
  title,
  description,
  accept,
  children,
  submit,
  error,
  disabled,
  className,
}: {
  className?: string;
  disabled?: boolean;
  controls: ReturnPoint;
  title: string;
  description: string;
  accept: ReactNode;
  children: ReactNode;
  submit: () => void;
  error?: string;
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) controls.close();
      }}
    >
      <DialogContent
        className={cn("reui-reference max-h-[90dvh] overflow-y-auto sm:max-w-md", className)}
        onCloseAutoFocus={controls.restore}
      >
        <DialogHeader className="min-w-0 pe-6">
          <DialogTitle className="wrap-anywhere">{title}</DialogTitle>
          <DialogDescription className="wrap-anywhere">{description}</DialogDescription>
        </DialogHeader>
        <form
          className="grid min-w-0 gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          {children}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={controls.close}>
              Cancel
            </Button>
            <Button type="submit" disabled={disabled}>
              {accept}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
