import { format } from "date-fns";
import { Plus } from "lucide-react";
import { useState } from "react";
import {
  Timeline,
  TimelineHeader,
  TimelineDate,
  TimelineIndicator,
  TimelineItem,
  TimelineSeparator,
  TimelineContent,
} from "@/components/reui/timeline";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogHeader,
  DialogDescription,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

export type TriageNote = { message: string; created: Date };

export function AddNote({
  append,
  disabled,
}: {
  append: (note: TriageNote) => void;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (!value) setText("");
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" disabled={disabled}>
          <Plus />
          Add note
        </Button>
      </DialogTrigger>
      <DialogContent className="reui-reference">
        <DialogHeader className="pe-5">
          <DialogTitle>Add note</DialogTitle>
          <DialogDescription>
            This internal note stays in this preview. No notification will be sent.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!text.trim()) return;
            append({ message: text.trim(), created: new Date() });
            setOpen(false);
            setText("");
          }}
        >
          <Field>
            <FieldLabel htmlFor="ticket-note">Note</FieldLabel>
            <Textarea
              id="ticket-note"
              className="min-h-28"
              value={text}
              onChange={(event) => setText(event.target.value)}
              required
              maxLength={1000}
            />
          </Field>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setOpen(false);
                setText("");
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!text.trim()}>
              Save note
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function TriageNotes({ notes }: { notes: TriageNote[] }) {
  return (
    <section aria-label="Internal notes" className="space-y-3">
      <h2 className="font-medium">Internal notes ({notes.length})</h2>
      <Timeline value={notes.length}>
        {notes.map(({ message, created }, index) => (
          <TimelineItem key={index} step={index + 1}>
            <TimelineHeader>
              <TimelineSeparator />
              <TimelineIndicator />
              <TimelineDate dateTime={created.toISOString()}>
                {format(created, "MMM d, yyyy 'at' h:mm a")}
              </TimelineDate>
            </TimelineHeader>
            <TimelineContent className="wrap-anywhere whitespace-pre-wrap text-foreground">
              {message}
            </TimelineContent>
          </TimelineItem>
        ))}
      </Timeline>
    </section>
  );
}
