import { useEffect, useId, useState } from "react";
import { format } from "date-fns";
import {
  Bell,
  BellOff,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleDot,
  CircleHelp,
  FileText,
  Hash,
  Inbox,
  Layers,
  Pencil,
  ShieldAlert,
  ShieldCheck,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import { CalendarSelect } from "@/components/reui/calendar-select";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { EntryLabelsPicker } from "./dialog-variants/workspace-final/free/labels-picker";
import { ProjectMembersPicker } from "./dialog-variants/workspace/free/members-picker";
import { PropertyPicker, QuickTips, type EditSheetProps } from "./sheet-edit-shared";
import {
  closeTicketEdits,
  fieldLabels,
  newTicket,
  pendingFields,
  ticketError,
  ticketFields,
  type Ticket,
  type TicketEditor,
  type TicketField,
} from "./sheet-edit-model";

const tips = [
  {
    hint: "Press Enter to save the channel.",
    detail:
      "Use the workspace channel name without a leading #. A valid name starts with a letter or number.",
  },
  {
    hint: "Save one row or apply all your edits together.",
    detail:
      "The check mark saves a single change. The cross discards that row and leaves other edits intact. Save changes handles all pending rows.",
  },
];
const help = {
  due: "The day the support team aims to resolve the issue.",
  sla: "Whether the response met the service level agreement.",
};
const options = {
  status: ["Open", "Pending", "In progress", "Resolved"],
  priority: ["Low", "Medium", "High", "Urgent"],
  source: ["Customer Portal", "Email", "Live chat", "Phone"],
  category: ["Access Request", "Bug report", "Account", "Payment"],
};
const forms = ["Workspace Access", "Login Help", "Payment Inquiry", "Product Feedback"];

function TicketValue({ field, ticket }: { field: TicketField; ticket: Ticket }) {
  switch (field) {
    case "due":
      return (
        <>
          <CalendarDays />
          {format(ticket.due, "MMM d, yyyy")}
        </>
      );
    case "status":
      return (
        <Badge
          variant={
            ticket.status === "Resolved"
              ? "success-light"
              : ticket.status === "Pending"
                ? "warning-light"
                : "info-light"
          }
        >
          <CircleDot />
          {ticket.status}
        </Badge>
      );
    case "priority":
      return (
        <>
          <Zap />
          {ticket.priority}
        </>
      );
    case "form":
      return (
        <>
          <FileText />
          {ticket.form}
        </>
      );
    case "tags":
      return ticket.tags.length ? (
        <span className="flex flex-wrap gap-1">
          {ticket.tags.map((tag) => (
            <Badge
              key={tag}
              variant={tag === "risk" ? "warning-light" : "secondary"}
              className="capitalize"
            >
              {tag}
            </Badge>
          ))}
        </span>
      ) : (
        "No tags"
      );
    case "sla":
      return ticket.sla ? (
        <Badge variant="success-light">
          <ShieldCheck /> SLA Met
        </Badge>
      ) : (
        <Badge variant="destructive-light">
          <ShieldAlert /> SLA Missed
        </Badge>
      );
    case "source":
      return (
        <>
          <Inbox />
          {ticket.source}
        </>
      );
    case "channel":
      return (
        <>
          <Hash />
          <span className="min-w-0 wrap-anywhere">{ticket.channel}</span>
        </>
      );
    case "category":
      return (
        <>
          <Layers />
          {ticket.category}
        </>
      );
    case "updates":
      return ticket.updates ? (
        <>
          <Bell /> Requester notified
        </>
      ) : (
        <>
          <BellOff /> Notifications off
        </>
      );
    case "owners":
      return null;
  }
}

function DateEditor({
  id,
  value,
  change,
}: {
  id: string;
  value: Date;
  change: (value: Date) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          aria-label="Due Date"
          variant="outline"
          className="w-full justify-start"
        >
          <CalendarDays />
          {format(value, "MMM d, yyyy")}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto max-w-[calc(100vw-2rem)] p-1">
        <CalendarSelect
          mode="single"
          required
          selected={value}
          defaultMonth={value}
          startMonth={new Date(2020, 0)}
          endMonth={new Date(2035, 11)}
          onSelect={(date) => {
            change(date);
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}

export function TicketControl({
  field,
  editing,
  values,
  change,
  id,
  surface,
  saveChannel,
}: {
  field: TicketField;
  editing: boolean;
  values: Ticket;
  change: <Key extends TicketField>(key: Key, value: Ticket[Key]) => void;
  id: string;
  surface?: HTMLDivElement | null;
  saveChannel: () => void;
}) {
  const common = {
    id,
    portalContainer: surface ?? undefined,
    contentClassName: "w-64 min-w-0 max-w-[min(var(--available-width),calc(100vw-3rem))]",
  };
  if (field === "owners")
    return (
      <ProjectMembersPicker
        {...common}
        readOnly={!editing}
        value={values.owners}
        onChange={(owners) => change("owners", owners)}
      />
    );
  if (!editing) return <TicketValue field={field} ticket={values} />;
  switch (field) {
    case "due":
      return <DateEditor id={id} value={values.due} change={(date) => change("due", date)} />;
    case "form":
      return (
        <PropertyPicker
          {...common}
          options={forms}
          icon={<FileText className="size-4" />}
          value={values.form}
          placeholder="Select request form"
          change={(name) => change("form", name)}
        />
      );
    case "tags":
      return (
        <EntryLabelsPicker
          {...common}
          value={values.tags}
          onChange={(tags) => change("tags", tags)}
        />
      );
    case "updates":
    case "sla":
      return (
        <div className="flex min-h-8 items-center gap-2">
          <Switch
            id={id}
            aria-label={fieldLabels[field]}
            checked={values[field]}
            onCheckedChange={(value) => change(field, value)}
          />
          <TicketValue field={field} ticket={values} />
        </div>
      );
    case "channel":
      return (
        <InputGroup>
          <InputGroupAddon>
            <Hash />
          </InputGroupAddon>
          <InputGroupInput
            id={id}
            maxLength={64}
            aria-label="Channel"
            value={values.channel}
            aria-invalid={!!ticketError("channel", values)}
            aria-describedby={ticketError("channel", values) ? id + "-error" : undefined}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                saveChannel();
              }
            }}
            onChange={(event) => change("channel", event.target.value)}
          />
        </InputGroup>
      );
    default:
      return (
        <Select value={values[field]} onValueChange={(value) => change(field, value)}>
          <SelectTrigger id={id} aria-label={fieldLabels[field]} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            {options[field].map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
  }
}

export default function TicketSheet({ surface, onClose }: EditSheetProps) {
  const prefix = useId();
  const [expanded, setExpanded] = useState(false);
  const [editor, setEditor] = useState<TicketEditor>(() => ({
    saved: newTicket(),
    edits: {},
    updated: false,
  }));
  const [pending, setPending] = useState<TicketField[] | null>(null);
  const [notice, setNotice] = useState("");
  const values = { ...editor.saved, ...editor.edits };
  const dirty = pendingFields(editor);
  const invalid = dirty.some((field) => ticketError(field, editor.edits));
  const hiddenDirty = dirty.filter((field) => ticketFields.indexOf(field) >= 8).length;
  function change<Key extends TicketField>(field: Key, value: Ticket[Key]) {
    if (pending) return;
    setNotice("");
    setEditor((current) => ({ ...current, edits: { ...current.edits, [field]: value } }));
  }
  function save(field: TicketField) {
    if (!pending && dirty.includes(field) && !ticketError(field, editor.edits)) setPending([field]);
  }
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => {
      const message =
        pending.length === 1 ? fieldLabels[pending[0]] + " saved" : "Ticket changes saved";
      setEditor((current) => closeTicketEdits(current, pending, true));
      setNotice(message);
      setPending(null);
      toast.success(message);
      requestAnimationFrame(() =>
        document.getElementById(prefix + "edit-" + pending[0])?.focus({ preventScroll: true }),
      );
    }, 350);
    return () => window.clearTimeout(timer);
  }, [pending, prefix]);

  return (
    <>
      <ScrollArea className="min-h-0 min-w-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:block!">
        <div className="grid min-w-0 grid-cols-1 gap-5 p-4 sm:p-5">
          <div className="space-y-2 sm:space-y-1">
            {ticketFields.slice(0, expanded ? ticketFields.length : 8).map((field) => {
              const label = fieldLabels[field];
              const id = prefix + field;
              const editing = field in editor.edits;
              const hint = field === "due" || field === "sla" ? help[field] : null;
              const error = ticketError(field, editor.edits);
              return (
                <div
                  key={field}
                  role="group"
                  aria-label={label}
                  className={
                    editing
                      ? "grid min-w-0 gap-1.5 rounded-lg border bg-muted/20 p-2"
                      : "group/row grid min-w-0 grid-cols-1 gap-x-2 sm:grid-cols-[37%_minmax(0,1fr)] sm:items-center"
                  }
                >
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    {editing ? <label htmlFor={id}>{label}</label> : label}
                    {hint && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            aria-label={label + " info"}
                            variant="ghost"
                            size="icon-xs"
                            type="button"
                          >
                            <CircleHelp />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-56">{hint}</TooltipContent>
                      </Tooltip>
                    )}
                  </div>
                  <div className="flex min-w-0 items-center gap-1">
                    <div className="flex min-w-0 flex-1 items-center gap-1.5 text-sm font-medium wrap-anywhere [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground">
                      <TicketControl
                        id={id}
                        field={field}
                        editing={editing}
                        values={values}
                        change={change}
                        surface={surface}
                        saveChannel={() => save("channel")}
                      />
                    </div>
                    {editing ? (
                      <div className="flex shrink-0 items-center gap-0.5">
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-label={"Discard " + label}
                          disabled={!!pending}
                          onClick={() => {
                            setEditor((current) => closeTicketEdits(current, [field], false));
                            setNotice("");
                            requestAnimationFrame(() =>
                              document
                                .getElementById(prefix + "edit-" + field)
                                ?.focus({ preventScroll: true }),
                            );
                          }}
                        >
                          <X />
                        </Button>
                        <Button
                          type="button"
                          size="icon-sm"
                          aria-label={"Save " + label}
                          disabled={!!pending || !dirty.includes(field) || !!error}
                          onClick={() => save(field)}
                        >
                          {pending?.includes(field) ? <Spinner /> : <Check />}
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        id={prefix + "edit-" + field}
                        aria-label={"Edit " + label}
                        disabled={!!pending}
                        className="shrink-0 text-muted-foreground sm:opacity-50 sm:group-hover/row:opacity-100 sm:focus-visible:opacity-100"
                        onClick={() => {
                          change(field, editor.saved[field]);
                          requestAnimationFrame(() =>
                            document.getElementById(id)?.focus({ preventScroll: true }),
                          );
                        }}
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                    )}
                  </div>
                  {error && <FieldError id={id + "-error"}>{error}</FieldError>}
                </div>
              );
            })}
            {expanded && (
              <dl className="grid grid-cols-1 gap-x-2 gap-y-1 py-1 text-sm sm:grid-cols-[37%_minmax(0,1fr)]">
                <dt className="text-muted-foreground">Created</dt>
                <dd>Dec 18, 2026 at 9:30 AM</dd>
                <dt className="text-muted-foreground">Updated</dt>
                <dd>{editor.updated ? "Just now" : "2 days ago"}</dd>
              </dl>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="-ml-2 text-xs text-muted-foreground"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? "Hide values" : "Show all values"}
              {expanded ? <ChevronDown /> : <ChevronRight />}
            </Button>
            {!expanded && hiddenDirty > 0 && (
              <p className="text-xs text-muted-foreground">
                {hiddenDirty} hidden {hiddenDirty === 1 ? "change" : "changes"}
              </p>
            )}
          </div>
          <QuickTips title="Ticket editing guide" tips={tips} />
        </div>
      </ScrollArea>
      <footer className="grid shrink-0 grid-cols-2 gap-2 border-t p-4">
        {notice && (
          <p role="status" className="col-span-2 text-xs text-muted-foreground">
            {notice}
          </p>
        )}
        <Button
          type="button"
          className="min-w-0 max-sm:px-1"
          disabled={!dirty.length || !!pending || invalid}
          onClick={() => setPending(ticketFields.filter((field) => field in editor.edits))}
        >
          {pending ? (
            <>
              <Spinner /> Saving…
            </>
          ) : (
            "Save changes"
          )}
        </Button>
        <Button type="button" variant="outline" aria-label="Close ticket" onClick={onClose}>
          Close
        </Button>
      </footer>
    </>
  );
}
