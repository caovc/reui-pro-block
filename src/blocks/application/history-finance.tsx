import { Download, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/reui/badge";
import { Timeline } from "@/components/reui/timeline";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { BlockMeta } from "@/data/types";
import { formatBytes, useFileUpload } from "@/hooks/use-file-upload";
import { cn } from "@/lib/utils";
import { Attachment } from "./history-attachment";
import {
  financeEvents,
  financeStatus,
  reviewers,
  type FinanceAction,
  type FinanceEvent,
  type FinanceState,
} from "./history-finance-model";
import { Participants } from "./history-shared";
import { ActivityRow } from "./history-updates";
import { useNestedDialogEscape } from "./nested-dialog-escape";
import { downloadContent } from "./navbar-variants/toolbars/download";

type FeedProps = {
  state: FinanceState;
  onChange: (next: FinanceState) => void;
};
type RecordProps = FeedProps & { item: FinanceEvent; command?: FinanceAction };

function Cancel() {
  return (
    <DialogClose asChild>
      <Button variant="outline">Cancel</Button>
    </DialogClose>
  );
}

// Free ReUI upload hook for validation, file selection and drag interaction.
function EvidencePicker({ attach }: { attach: (file: File) => void }) {
  const [{ files, errors, isDragging }, actions] = useFileUpload({
    accept: ".pdf,.txt,.csv,.png,.jpg,.jpeg",
    maxSize: 5 * 1024 * 1024,
  });
  const selected = files[0]?.file;
  const url = files[0]?.preview;
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  return (
    <>
      <div
        className={cn(
          "space-y-3 rounded-lg border border-dashed p-4 text-center",
          isDragging && "border-primary bg-muted",
        )}
        onDragEnter={actions.handleDragEnter}
        onDragLeave={actions.handleDragLeave}
        onDragOver={actions.handleDragOver}
        onDrop={actions.handleDrop}
      >
        <input
          {...actions.getInputProps()}
          tabIndex={-1}
          className="sr-only"
          aria-label="Case evidence"
        />
        <p className="text-xs text-muted-foreground">
          Drop a PDF, TXT, CSV, PNG or JPEG file here. Maximum 5 MB.
        </p>
        <Button variant="outline" onClick={actions.openFileDialog}>
          <Upload />
          Choose file
        </Button>
        {selected && (
          <p className="wrap-anywhere">
            {selected.name} · {formatBytes(selected.size)}
          </p>
        )}
        {(errors.length > 0 || selected?.size === 0) && (
          <p role="alert" className="text-xs wrap-anywhere text-destructive">
            {errors[0] ?? "Select a nonempty file."}
          </p>
        )}
      </div>
      <DialogFooter>
        <Cancel />
        <Button
          disabled={!selected?.size || errors.length > 0}
          onClick={() => {
            if (selected instanceof File && selected.size) attach(selected);
          }}
        >
          Attach evidence
        </Button>
      </DialogFooter>
    </>
  );
}

function RecordAction({ item, state, command, onChange }: RecordProps) {
  const [open, setOpen] = useState(false);
  const dialogId = useNestedDialogEscape(open, () => setOpen(false));
  const [assignee, setAssignee] = useState("");
  const status = financeStatus(item, state);
  function save(change: FinanceState) {
    onChange({ ...state, ...change });
    setOpen(false);
  }
  const canReview = command === "Review" && !state.cleared && !state.reviewed;
  const clear = command === "Clear";
  const label = clear && state.cleared ? "Reopen" : command;
  return (
    <Dialog
      open={open}
      onOpenChange={(show) => {
        if (show) setAssignee(state.assignee ?? "");
        setOpen(show);
      }}
    >
      <DialogTrigger asChild>
        {command ? (
          <Button
            variant={command === "Review" || command === "Upload" ? "default" : "outline"}
            size="xs"
          >
            {label}
          </Button>
        ) : (
          <button
            type="button"
            className="font-medium text-foreground underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-ring"
          >
            {item.id}
          </button>
        )}
      </DialogTrigger>
      <DialogContent data-nested-dialog={dialogId} className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader className="pe-5">
          <DialogTitle>
            {label ?? item.topic} · {item.id}
          </DialogTitle>
          <DialogDescription>
            {item.actor} · {item.time}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {status && <Badge variant="outline">{status}</Badge>}
          <p>{item.details}</p>
          {item.id === "CASE-427" && state.assignee && <p>Assigned to {state.assignee}</p>}
          <p className="text-xs text-muted-foreground">
            Local preview only. No payment or file leaves this device.
          </p>
        </div>
        {command === "Upload" ? (
          <EvidencePicker attach={(evidence) => save({ evidence })} />
        ) : command === "Assign" ? (
          <>
            <RadioGroup aria-label="Case owner" value={assignee} onValueChange={setAssignee}>
              {reviewers.map((name) => (
                <Label className="gap-3 rounded-lg border p-3" key={name}>
                  <RadioGroupItem value={name} aria-label={name} />
                  {name}
                </Label>
              ))}
            </RadioGroup>
            <DialogFooter>
              <Cancel />
              <Button disabled={!assignee} onClick={() => save({ assignee })}>
                Assign owner
              </Button>
            </DialogFooter>
          </>
        ) : (
          <DialogFooter>
            {canReview || clear ? (
              <Cancel />
            ) : (
              <DialogClose asChild>
                <Button variant="outline">Done</Button>
              </DialogClose>
            )}
            {canReview && <Button onClick={() => save({ reviewed: true })}>Mark reviewed</Button>}
            {clear && (
              <Button onClick={() => save({ cleared: !state.cleared })}>
                {state.cleared ? "Reopen flag" : "Clear flag"}
              </Button>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function FinanceFeed({ state, onChange, expanded }: FeedProps & { expanded?: boolean }) {
  const records = expanded ? financeEvents : financeEvents.slice(0, 5);
  return (
    <Timeline defaultValue={0}>
      {records.map((item, index) => {
        const props = { item, state, onChange };
        const status = financeStatus(item, state);
        const evidence = item.id === "CASE-427" ? state.evidence : undefined;
        return (
          <ActivityRow
            key={item.id}
            step={index + 1}
            avatar={item.actor}
            title={
              <>
                <span className="font-medium text-foreground">{item.actor}</span> {item.action}{" "}
                {item.id.includes("-") ? (
                  <RecordAction {...props} />
                ) : (
                  <span className="font-medium">{item.id}</span>
                )}
              </>
            }
          >
            <p className="text-xs leading-4">{item.summary}</p>
            {item.commands && (
              <div className="flex flex-wrap gap-1.5 text-foreground">
                {item.commands.map((command) => (
                  <RecordAction key={command} {...props} command={command} />
                ))}
              </div>
            )}
            {item.participants && <Participants names={item.participants} />}
            {item.file && <Attachment file={item.file} />}
            {item.id === "CASE-427" && state.assignee && (
              <p className="text-xs">Assigned to {state.assignee}</p>
            )}
            {evidence && (
              <Button
                variant="outline"
                size="xs"
                className="max-w-full"
                aria-label={"Download " + evidence.name}
                onClick={() => downloadContent(evidence.name, evidence)}
              >
                <Download />
                <span className="truncate">{evidence.name}</span>
              </Button>
            )}
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
              {item.time}
              <Badge variant="outline">
                <span className={cn("size-1.5 rounded-full", item.color)} />
                {item.topic}
              </Badge>
              {status && (
                <Badge
                  variant={
                    status === "Due Tomorrow"
                      ? "destructive-light"
                      : status === "High" || status === "Needs Evidence"
                        ? "warning-light"
                        : "success-light"
                  }
                >
                  {status}
                </Badge>
              )}
            </div>
          </ActivityRow>
        );
      })}
    </Timeline>
  );
}

export default function FinanceHistory({ block }: { block: BlockMeta }) {
  const [state, setState] = useState<FinanceState>({});
  return (
    <section
      aria-label={block.name}
      className="reui-reference mx-auto w-full max-w-[31rem] space-y-5 px-6 py-6 sm:py-12"
    >
      <header className="space-y-0.5">
        <h1 className="font-semibold">Finance Activity</h1>
        <p className="text-sm text-muted-foreground">
          Payouts, risk, invoices, and ledger updates.
        </p>
      </header>
      <FinanceFeed state={state} onChange={setState} />
    </section>
  );
}
