// Both ticket editors use the same free calendar, labels, form and member pickers.
// This standalone view keeps every triage field visible and adds internal notes.
import { Check, CircleCheck, Clock3, Pencil, X } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";
import {
  Frame,
  FrameHeader,
  FrameTitle,
  FrameDescription,
  FramePanel,
  FrameFooter,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";
import { cn } from "@/lib/utils";
import { Hint } from "./wizard-billing-fields";
import { TicketControl } from "./sheet-ticket";
import {
  closeTicketEdits,
  fieldLabels,
  newTicket,
  pendingFields,
  ticketError,
  type Ticket,
  type TicketEditor,
  type TicketField,
} from "./sheet-edit-model";
import { AddNote, TriageNotes, type TriageNote } from "./editor-ticket-notes";

const order: TicketField[] = [
  "due",
  "status",
  "sla",
  "priority",
  "source",
  "channel",
  "form",
  "category",
  "tags",
  "owners",
  "updates",
];
const hints: Partial<Record<TicketField, string>> = {
  due: "Target date for resolving the request.",
  sla: "Track whether this ticket met its service level agreement.",
};
const rowClass =
  "grid min-w-0 items-center gap-1 px-4 py-1.5 sm:min-h-[45px] sm:grid-cols-[9.125rem_minmax(0,1fr)]";
const display =
  "flex min-w-0 items-center gap-2 py-1.5 pl-3 font-medium wrap-anywhere sm:pl-0 [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground";

function focusEditor(id: string) {
  requestAnimationFrame(() => document.getElementById(id)?.focus({ preventScroll: true }));
}

export default function TicketProperties({ block }: { block: BlockMeta }) {
  const prefix = useId();
  const [editor, setEditor] = useState<TicketEditor>(() => ({
    saved: { ...newTicket(), due: new Date(2026, 3, 30) },
    edits: {},
    updated: false,
  }));
  const [notes, setNotes] = useState<TriageNote[]>([]);
  const [pending, setPending] = useState<TicketField[] | null>(null);
  const [notice, setNotice] = useState("");
  const active = order.filter((field) => field in editor.edits);
  const dirty = pendingFields(editor);
  const values = { ...editor.saved, ...editor.edits };
  const invalid = active.some((field) => ticketError(field, editor.edits));
  function update<Key extends TicketField>(field: Key, value: Ticket[Key]) {
    if (pending) return;
    setEditor((current) => ({ ...current, edits: { ...current.edits, [field]: value } }));
    setNotice("");
  }
  function discard(fields: TicketField[]) {
    if (pending) return;
    setEditor((current) => closeTicketEdits(current, fields, false));
    setNotice(fields.length === 1 ? fieldLabels[fields[0]] + " discarded" : "Changes discarded");
    focusEditor(prefix + "edit-" + fields[0]);
  }
  function save(fields: TicketField[]) {
    if (
      pending ||
      !fields.some((field) => dirty.includes(field)) ||
      fields.some((field) => ticketError(field, editor.edits))
    )
      return;
    setPending(fields);
  }
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => {
      const message =
        pending.length === 1 ? fieldLabels[pending[0]] + " saved" : "Ticket changes saved";
      setEditor((current) => closeTicketEdits(current, pending, true));
      setPending(null);
      setNotice(message);
      toast.success(message);
      focusEditor(prefix + "edit-" + pending[0]);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [pending, prefix]);

  return (
    <TooltipProvider>
      <section
        aria-label={block.name}
        className="reui-reference flex min-h-dvh min-w-0 items-center justify-center px-4 py-6 text-sm"
      >
        <Frame spacing="sm" className="w-full max-w-lg min-w-0">
          <FrameHeader className="flex-row flex-wrap items-start justify-between gap-2">
            <div>
              <FrameTitle>
                <h1>Ticket Details</h1>
              </FrameTitle>
              <FrameDescription className="text-sm">
                Operational fields for triage.
              </FrameDescription>
            </div>
            <AddNote
              disabled={!!pending}
              append={(note) => {
                setNotes((existing) => [...existing, note]);
                setNotice("Internal note added");
              }}
            />
          </FrameHeader>
          <FramePanel aria-busy={!!pending} className="min-w-0 divide-y p-0">
            {order.map((field) => {
              const id = prefix + field;
              const label = fieldLabels[field];
              const editing = active.includes(field);
              const error = ticketError(field, editor.edits);
              const hint = hints[field];
              return (
                <div
                  key={field}
                  role="group"
                  aria-label={label}
                  className={cn(rowClass, "group/property", editing && "bg-muted/20")}
                >
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    {editing ? <label htmlFor={id}>{label}</label> : label}
                    {hint && <Hint name={label + " info"} detail={hint} />}
                  </div>
                  <div className="min-w-0">
                    <div className="flex min-w-0 flex-wrap items-center gap-1">
                      <div
                        className={cn(editing ? "min-w-0 flex-1 basis-40" : display)}
                        onKeyDown={(event) => {
                          if (
                            field === "channel" &&
                            editing &&
                            event.key === "Escape" &&
                            !event.nativeEvent.isComposing
                          ) {
                            event.preventDefault();
                            discard([field]);
                          }
                        }}
                      >
                        <TicketControl
                          field={field}
                          id={id}
                          values={values}
                          editing={editing}
                          change={update}
                          saveChannel={() => save(["channel"])}
                        />
                      </div>
                      {editing ? (
                        <div className="ms-auto flex shrink-0 gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={"Discard " + label}
                            disabled={!!pending}
                            onClick={() => discard([field])}
                          >
                            <X />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-xs"
                            aria-label={"Save " + label}
                            disabled={!!pending || !dirty.includes(field) || !!error}
                            onClick={() => save([field])}
                          >
                            {pending?.includes(field) ? <Spinner /> : <Check />}
                          </Button>
                        </div>
                      ) : (
                        <Button
                          id={prefix + "edit-" + field}
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label={"Edit " + label}
                          disabled={!!pending}
                          className="shrink-0 text-muted-foreground sm:opacity-0 sm:group-hover/property:opacity-100 sm:focus-visible:opacity-100"
                          onClick={() => {
                            update(field, editor.saved[field]);
                            focusEditor(id);
                          }}
                        >
                          <Pencil />
                        </Button>
                      )}
                    </div>
                    {error && <FieldError id={id + "-error"}>{error}</FieldError>}
                  </div>
                </div>
              );
            })}
            <div className={rowClass}>
              <div className="text-muted-foreground">Created</div>
              <div className={display}>
                <Clock3 />
                Jan 21, 2026 at 10:16 PM
              </div>
            </div>
            <div className={rowClass}>
              <div className="text-muted-foreground">Updated</div>
              <div className={display}>
                <CircleCheck />
                Just now
              </div>
            </div>
          </FramePanel>
          <p className="sr-only" role="status">
            {pending ? "Saving ticket changes" : notice}
          </p>
          {active.length > 1 && (
            <FrameFooter className="flex-row flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!!pending}
                onClick={() => discard(active)}
              >
                Discard all
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={!!pending || !dirty.length || invalid}
                onClick={() => save(active)}
              >
                {pending && pending.length > 1 && <Spinner />}Save all
              </Button>
            </FrameFooter>
          )}
          {notes.length > 0 && (
            <FramePanel>
              <TriageNotes notes={notes} />
            </FramePanel>
          )}
        </Frame>
      </section>
    </TooltipProvider>
  );
}
