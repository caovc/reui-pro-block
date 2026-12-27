// ReUI c-table-1, c-hover-card-1, c-alert-dialog-1 and c-code-block-1.
// Share the local editor's key labels and use a separate revoked state here.
import { useEffect, useId, useRef, useState } from "react";
import { Ban, Ellipsis, Globe, Lock, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription } from "@/components/ui/empty";
import { HoverCard, HoverCardTrigger, HoverCardContent } from "@/components/ui/hover-card";
import {
  Table,
  TableHead,
  TableHeader,
  TableBody,
  TableCell,
  TableRow,
} from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { initials } from "./agenda-model";
import { keyValue } from "./editor-keys-model";
import { MetricMenu } from "./metrics-gauge-menu";
import { CopyValue } from "./technical-inspector";
import { ExampleConfirmation } from "./preferences-keys-confirm";
import { NewKeyDialog } from "./preferences-keys-dialog";
import {
  newDeveloperKey,
  originalKeys,
  previewKey,
  updateDeveloperKeys,
  type DeveloperKey,
  type KeyAction,
} from "./preferences-keys-model";
import { QuickStart } from "./preferences-keys-samples";

type Action = { key: DeveloperKey; action: KeyAction; anchor: HTMLButtonElement | null };

function Domains({ row }: { row: DeveloperKey }) {
  const [open, setOpen] = useState(false);
  if (!row.domains.length) return <span className="text-muted-foreground">Server only</span>;
  return (
    <div className="flex min-w-0 items-center gap-1.5">
      <span className="min-w-0 truncate">{row.domains[0]}</span>
      {row.domains.length > 1 && (
        <HoverCard open={open} onOpenChange={setOpen} openDelay={150}>
          <HoverCardTrigger asChild>
            <Badge asChild variant="outline">
              <button
                type="button"
                aria-label={"Domains for " + row.name}
                onClick={() => setOpen(true)}
              >
                +{row.domains.length - 1}
              </button>
            </Badge>
          </HoverCardTrigger>
          <HoverCardContent className="reui-reference w-auto max-w-64 text-sm">
            <p className="mb-1 font-medium">Allowed domains</p>
            <ul>
              {row.domains.map((domain) => (
                <li key={domain}>{domain}</li>
              ))}
            </ul>
          </HoverCardContent>
        </HoverCard>
      )}
    </div>
  );
}

function KeyRow({
  row,
  show,
  feedback,
}: {
  row: DeveloperKey;
  show: (action: Action) => void;
  feedback: (message: string) => void;
}) {
  const publishable = row.kind === "publishable";
  const apply = (action: KeyAction) => (anchor: HTMLButtonElement | null) =>
    show({ action, key: row, anchor });
  const label = previewKey(row);
  const owner = row.owners[0];
  return (
    <TableRow className={cn(row.revoked && "text-muted-foreground")}>
      <TableCell className="whitespace-normal">
        <p className="font-medium wrap-anywhere">{row.name}</p>
        <p
          className={cn(
            "mt-0.5 text-xs",
            row.revoked ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {row.revoked ? "Revoked " + row.revoked : row.lastUsed}
        </p>
      </TableCell>
      <TableCell>
        <div className="flex min-w-0 items-center gap-1">
          <code
            className={cn(
              "min-w-0 truncate text-xs text-muted-foreground",
              row.revoked && "line-through",
            )}
          >
            <span className="max-[375px]:hidden">{label}</span>
            <span className="min-[375px]:hidden">demo…{label.slice(-4)}</span>
          </code>
          {!row.revoked && (
            <CopyValue
              label={"Copy " + row.name + " key"}
              value={keyValue(row)}
              onCopy={() => feedback("Copied the demo value for " + row.name + ".")}
              onCopyError={() => feedback("Copy the demo value manually · " + keyValue(row))}
            />
          )}
        </div>
      </TableCell>
      <TableCell className="hidden sm:table-cell">
        <Badge variant={publishable ? "success-light" : "warning-light"}>
          {publishable ? (
            <>
              <Globe />
              Publishable
            </>
          ) : (
            <>
              <Lock />
              Secret
            </>
          )}
        </Badge>
      </TableCell>
      <TableCell className="hidden min-[928px]:table-cell">
        <Domains row={row} />
      </TableCell>
      <TableCell className="hidden md:table-cell">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Tooltip>
            <TooltipTrigger asChild>
              <Avatar size="sm" className="size-5" aria-label={"Created by " + owner} tabIndex={0}>
                <AvatarFallback className="text-[9px]">{initials(owner)}</AvatarFallback>
              </Avatar>
            </TooltipTrigger>
            <TooltipContent>Created by {owner}</TooltipContent>
          </Tooltip>
          {row.created}
        </div>
      </TableCell>
      <TableCell className="text-end">
        <MetricMenu
          label={"Actions for " + row.name}
          triggerIcon={Ellipsis}
          className="size-7 text-foreground"
          contentClassName="w-40"
          items={
            row.revoked
              ? [
                  {
                    name: "Delete Key",
                    icon: Trash2,
                    destructive: true,
                    dialog: true,
                    run: apply("Delete Key"),
                  },
                ]
              : [
                  { name: "Roll Key", icon: RefreshCw, dialog: true, run: apply("Roll Key") },
                  {
                    name: "Revoke Key",
                    icon: Ban,
                    dialog: true,
                    destructive: true,
                    run: apply("Revoke Key"),
                  },
                ]
          }
        />
      </TableCell>
    </TableRow>
  );
}

export default function DeveloperKeys({ block }: BlockProps) {
  const [rows, setRows] = useState(originalKeys);
  const [create, setCreate] = useState<HTMLElement | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [message, setMessage] = useState("");
  const button = useRef<HTMLButtonElement>(null);
  const next = useRef(originalKeys.length + 1);
  const toastId = useId();
  useEffect(
    () => () => {
      toast.dismiss(toastId);
    },
    [toastId],
  );
  const change = (after: DeveloperKey[], feedback: string) => {
    const before = rows;
    setRows(after);
    setMessage("");
    toast.success(feedback, {
      id: toastId,
      action: {
        label: "Undo",
        onClick: () => setRows((current) => (current === after ? before : current)),
      },
    });
  };
  const close = () => setAction(null);
  return (
    <TooltipProvider>
      <section aria-label={block.name} className="reui-reference w-full p-4 sm:py-12">
        <div className="mx-auto grid w-full max-w-4xl grid-cols-1 gap-8">
          <header className="text-center">
            <h1 className="text-2xl font-semibold tracking-tight">API Keys</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Authenticate requests from your servers and browsers.
            </p>
            <Button
              ref={button}
              type="button"
              className="mt-4 h-7.5"
              onClick={(event) => setCreate(event.currentTarget)}
            >
              <Plus />
              New Key
            </Button>
          </header>
          <Card className="min-w-0 gap-0 py-0">
            {rows.length ? (
              <Table aria-label="API Keys" className="table-fixed">
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead className="w-44 max-[375px]:w-28">Key</TableHead>
                    <TableHead className="hidden w-32 sm:table-cell">Type</TableHead>
                    <TableHead className="hidden w-48 min-[928px]:table-cell">Domains</TableHead>
                    <TableHead className="hidden w-28 md:table-cell">Created</TableHead>
                    <TableHead className="w-11">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <KeyRow key={row.id} row={row} show={setAction} feedback={setMessage} />
                  ))}
                </TableBody>
              </Table>
            ) : (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>No API keys</EmptyTitle>
                  <EmptyDescription>Create a new demo key to get started.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
            {message && (
              <p role="status" className="border-t p-3 text-sm wrap-anywhere select-text">
                {message}
              </p>
            )}
          </Card>
          <QuickStart />
        </div>
        {create && (
          <NewKeyDialog
            anchor={create}
            rows={rows}
            close={() => setCreate(null)}
            save={(draft) => {
              const row = newDeveloperKey(draft, next.current++);
              change([row, ...rows], row.name + " created in preview.");
            }}
          />
        )}
        {action && (
          <ExampleConfirmation
            title={action.action + "?"}
            label={action.action}
            destructive={action.action !== "Roll Key"}
            description={
              action.key.name +
              " · " +
              (action.action === "Roll Key"
                ? "Replace this local demo value."
                : action.action === "Revoke Key"
                  ? "Disable copying and keep this row for review."
                  : "Remove this revoked example from the table.")
            }
            anchor={action.anchor}
            fallback={button}
            close={close}
            apply={() => {
              const updated = updateDeveloperKeys(rows, action.key.id, action.action);
              change(
                updated,
                action.key.name +
                  (action.action === "Roll Key"
                    ? " rolled."
                    : action.action === "Revoke Key"
                      ? " revoked."
                      : " deleted."),
              );
              close();
            }}
          />
        )}
      </section>
    </TooltipProvider>
  );
}
