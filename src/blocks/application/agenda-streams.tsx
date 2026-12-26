import { useId, useRef, useState } from "react";
import { ChevronDown, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { replaceItem } from "./agenda-model";
import {
  colors,
  deleteStream,
  streamError,
  type Meeting,
  type Stream,
} from "./agenda-personal-model";
import { RemoveButton } from "./agenda-ui";

export type StreamProps<T extends { resourceId: string; readOnly?: boolean } = Meeting> = {
  streams: Stream[];
  events: T[];
  hotel: boolean;
  department?: boolean;
  onChange: (streams: Stream[], events: T[]) => void;
};

export function Streams<T extends { resourceId: string; readOnly?: boolean }>({
  streams,
  events,
  hotel,
  onChange,
  rail = false,
  department = false,
}: { rail?: boolean } & StreamProps<T>) {
  const id = useId();
  const counter = useRef(0);
  const button = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Stream | null>(null);
  const [attempted, setAttempted] = useState(false);
  const noun = department ? "department" : hotel ? "stream" : "calendar";
  const title = department ? "Departments" : hotel ? "Streams" : "Calendars";
  const locked =
    department && events.some((item) => item.resourceId === editing?.id && item.readOnly);
  const invalid = editing && streamError(streams, editing);
  const count = events.filter((event) => event.resourceId === editing?.id).length;
  function edit(node: HTMLButtonElement, stream?: Stream) {
    opener.current = rail ? node : button.current;
    setOpen(false);
    setAttempted(false);
    setEditing(stream ?? { id: "", title: "", color: colors.Indigo, visible: true });
  }
  function save() {
    if (!editing) return;
    if (invalid) {
      setAttempted(true);
      document.getElementById(id + "-title")?.focus();
      return;
    }
    const next = {
      ...editing,
      id: editing.id || id + "-list-" + ++counter.current,
      title: editing.title.trim(),
    };
    onChange(replaceItem(streams, next), events);
    setEditing(null);
  }
  const list = (
    <div className="grid min-w-0 gap-1">
      <h2 className="px-2 pb-1 text-xs font-medium text-muted-foreground">
        {rail ? "My Calendars" : title}
      </h2>
      {streams.map((stream) => (
        <div
          className="group/list flex min-w-0 items-center gap-1 rounded-md hover:bg-muted/60"
          key={stream.id}
        >
          <Field orientation="horizontal" className="min-w-0 flex-1 gap-2 pl-2">
            <Checkbox
              id={id + stream.id}
              aria-label={stream.title}
              checked={stream.visible}
              style={{
                backgroundColor: stream.visible ? stream.color : undefined,
                borderColor: stream.color,
                color: "white",
              }}
              onCheckedChange={(checked) =>
                onChange(replaceItem(streams, { ...stream, visible: checked === true }), events)
              }
            />
            <FieldLabel
              htmlFor={id + stream.id}
              className="min-w-0 flex-1 cursor-pointer py-1.5 font-normal"
            >
              <span className="truncate">{stream.title}</span>
            </FieldLabel>
          </Field>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={"Edit " + stream.title}
            className="text-muted-foreground pointer-fine:opacity-0 group-hover/list:opacity-100 focus-visible:opacity-100"
            onClick={(event) => edit(event.currentTarget, stream)}
          >
            <Pencil className="size-3.5" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="ghost"
        className={
          rail
            ? "justify-start px-2 font-normal text-muted-foreground"
            : "justify-start rounded-none border-t px-2 font-normal"
        }
        onClick={(event) => edit(event.currentTarget)}
      >
        <Plus />
        New {noun}
      </Button>
    </div>
  );
  return (
    <>
      {rail ? (
        list
      ) : (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              ref={button}
              type="button"
              variant="outline"
              aria-label={title}
              className="gap-1.5 px-2"
            >
              <span className="flex -space-x-1.5" aria-hidden>
                {streams.slice(0, 8).map((stream) => (
                  <span
                    key={stream.id}
                    className="size-3.5 rounded-full border-2 border-background"
                    style={{ backgroundColor: stream.color, opacity: stream.visible ? 1 : 0.18 }}
                  />
                ))}
              </span>
              {!hotel && (
                <span className={department ? "max-sm:sr-only" : "max-[350px]:sr-only"}>
                  {title}
                </span>
              )}
              <ChevronDown className="text-muted-foreground" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            className="reui-reference max-h-[min(26rem,70svh)] w-56 overflow-auto p-2"
            onCloseAutoFocus={(event) => {
              if (editing) event.preventDefault();
            }}
          >
            {list}
          </PopoverContent>
        </Popover>
      )}
      <Dialog
        open={!!editing}
        onOpenChange={(visible) => {
          if (!visible) setEditing(null);
        }}
      >
        {editing && (
          <DialogContent
            className="reui-reference max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-sm"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              const node = opener.current;
              (node?.isConnected ? node : button.current)?.focus();
            }}
          >
            <DialogHeader>
              <DialogTitle>
                {editing.id ? "Edit" : "New"} {noun}
              </DialogTitle>
              <DialogDescription>Choose a name and color for this {noun}.</DialogDescription>
            </DialogHeader>
            <form
              className="grid min-w-0 gap-5"
              onSubmit={(event) => {
                event.preventDefault();
                save();
              }}
            >
              <Field className="gap-1.5">
                <FieldLabel htmlFor={id + "-title"}>
                  {department ? "Department name" : hotel ? "Stream name" : "Calendar name"}
                </FieldLabel>
                <Input
                  autoFocus
                  id={id + "-title"}
                  value={editing.title}
                  aria-invalid={attempted && !!invalid}
                  maxLength={48}
                  onChange={(event) => setEditing({ ...editing, title: event.target.value })}
                />
                {attempted && invalid && <FieldError>{invalid}</FieldError>}
              </Field>
              <Field className="gap-2">
                <FieldLabel>Color</FieldLabel>
                <RadioGroup
                  aria-label="Color"
                  value={editing.color}
                  onValueChange={(color) => setEditing({ ...editing, color })}
                  className="flex flex-wrap gap-2"
                >
                  {Object.entries(colors).map(([name, color]) => (
                    <RadioGroupItem
                      key={color}
                      aria-label={name}
                      value={color}
                      className="size-6 border-0 text-white"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </RadioGroup>
              </Field>
              {locked && (
                <p className="text-xs text-muted-foreground">
                  Unpublish the shifts in this department before deleting it.
                </p>
              )}
              <DialogFooter className="flex-row flex-wrap items-center justify-end">
                {editing.id && (
                  <RemoveButton
                    label={"Delete " + noun}
                    disabled={streams.length === 1 || locked}
                    description={
                      "Remove " +
                      editing.title +
                      " and its " +
                      count +
                      " " +
                      (department ? "shifts" : hotel ? "bookings" : "events") +
                      " from this preview."
                    }
                    onConfirm={() => {
                      const result = deleteStream(streams, events, editing.id);
                      onChange(result.streams, result.events);
                      setEditing(null);
                    }}
                  />
                )}
                <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit">{editing.id ? "Save changes" : "Create " + noun}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
