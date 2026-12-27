// Adapt the free ReUI c-calendar-24 optional single-day picker to a form field.
// The existing member picker and schedule clock keep both UI foundations aligned.
import { useEffect, useId, useRef, useState } from "react";
import { format } from "date-fns";
import { CalendarDays, CheckCircle, Link } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import {
  Frame,
  FrameHeader,
  FrameDescription,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import type { BlockMeta } from "@/data/types";
import { useFileUpload } from "@/hooks/use-file-upload";
import { PeoplePicker } from "./agenda-editor";
import { time12, timeValue } from "./booking-clock";
import { ScheduleFiles } from "./booking-create-files";
import { bookingErrors, emptyDraft, members, type BookingDraft } from "./booking-model";
import { BookingStage } from "./booking-shared";
import { Choice } from "./wizard-billing-fields";

const times = Array.from({ length: 96 }, (_, index) => timeValue(index * 15));
const labels = times.map((value) => time12(value));

function ScheduleDate({
  date,
  select,
  error,
}: {
  date?: Date;
  select: (day: Date) => void;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <Field className="min-w-0 gap-1.5" data-invalid={!!error}>
      <FieldLabel htmlFor={id}>Date</FieldLabel>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            id={id}
            aria-label="Select the date"
            aria-invalid={!!error}
            className="w-full min-w-0 justify-between font-normal"
          >
            <span className={date ? "truncate" : "truncate text-muted-foreground"}>
              {date ? format(date, "PPP") : "Select the date"}
            </span>
            <CalendarDays className="text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="reui-reference w-auto max-w-[calc(100vw-1rem)] p-0"
          aria-label="Schedule date"
        >
          <Calendar
            mode="single"
            required
            autoFocus
            selected={date}
            defaultMonth={date}
            onSelect={(next) => {
              select(next);
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {error && <FieldError>{error}</FieldError>}
    </Field>
  );
}

export default function CreateSchedule({ block }: { block: BlockMeta }) {
  const id = useId();
  const root = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [validate, setValidate] = useState(false);
  const [created, setCreated] = useState(false);
  const previews = useRef(new Set<string>());
  const upload = useFileUpload({
    multiple: true,
    maxSize: 2 * 1024 * 1024,
    maxFiles: 3,
    accept: "image/*",
    onFilesAdded: (files) => {
      for (const item of files) if (item.preview) previews.current.add(item.preview);
    },
  });
  // The hook releases previews on removal. Also release any still mounted when leaving this block.
  useEffect(() => {
    const pending = previews.current;
    return () => {
      for (const url of pending) URL.revokeObjectURL(url);
      pending.clear();
    };
  }, []);
  const errors = validate ? bookingErrors(draft) : {};
  function change(patch: Partial<BookingDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
  }
  function edit(reset: boolean) {
    if (reset) {
      setDraft(emptyDraft());
      upload[1].clearFiles();
      previews.current.clear();
    }
    setValidate(false);
    setCreated(false);
    requestAnimationFrame(() => document.getElementById(id + "-name")?.focus());
  }
  function submit() {
    const invalid = bookingErrors(draft);
    setValidate(true);
    if (Object.keys(invalid).length || upload[0].errors.length) {
      const target = invalid.name
        ? "input[required]"
        : invalid.members
          ? '[aria-label="Members"]'
          : invalid.day
            ? '[aria-label="Select the date"]'
            : invalid.start
              ? '[aria-label="Start time"]'
              : invalid.end
                ? '[aria-label="End time"]'
                : upload[0].errors.length
                  ? '[role="alert"] button'
                  : 'input[type="url"]';
      requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(target)?.focus());
      return;
    }
    setCreated(true);
    requestAnimationFrame(() => document.getElementById(id + "-created")?.focus());
  }
  return (
    <BookingStage block={block} wide>
      <Frame className="min-w-0">
        <FrameHeader className="gap-0 px-2 py-1">
          <FrameTitle role="heading" aria-level={1}>
            Create schedule
          </FrameTitle>
          <FrameDescription>Complete the form below to create a schedule</FrameDescription>
        </FrameHeader>
        <FramePanel className="min-w-0 p-0">
          {created && draft.day ? (
            <div className="grid min-w-0 grid-cols-1 gap-5 p-5">
              <Alert variant="success" tabIndex={-1} id={id + "-created"}>
                <CheckCircle />
                <AlertTitle>Schedule created locally</AlertTitle>
                <AlertDescription>
                  No invites were sent. Attachments stay in this preview.
                </AlertDescription>
              </Alert>
              <dl className="grid min-w-0 gap-3 [overflow-wrap:anywhere]">
                {[
                  ["Schedule name", draft.name.trim()],
                  ["Members", draft.members.join(", ")],
                  ["Date", format(draft.day, "PPP")],
                  ["Time", time12(draft.start) + " – " + time12(draft.end)],
                  ["Files", upload[0].files.map((item) => item.file.name).join(", ")],
                  ["Link", draft.link.trim()],
                  ["Description", draft.description.trim()],
                ].map(
                  ([title, value]) =>
                    value && (
                      <div key={title} className="grid min-w-0 gap-0.5">
                        <dt className="text-muted-foreground">{title}</dt>
                        <dd className="whitespace-pre-line">{value}</dd>
                      </div>
                    ),
                )}
              </dl>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => edit(false)}>
                  Edit schedule
                </Button>
                <Button onClick={() => edit(true)}>New schedule</Button>
              </div>
            </div>
          ) : (
            <form
              ref={root}
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
              noValidate
            >
              <FieldGroup className="min-w-0 gap-5 p-5 max-[350px]:p-3 [&_[data-slot=field]]:gap-1">
                <Field className="min-w-0 gap-1.5" data-invalid={!!errors.name}>
                  <FieldLabel htmlFor={id + "-name"}>Schedule name</FieldLabel>
                  <Input
                    required
                    id={id + "-name"}
                    value={draft.name}
                    maxLength={100}
                    autoComplete="off"
                    aria-invalid={!!errors.name}
                    placeholder="Enter the schedule name"
                    onChange={(event) => change({ name: event.target.value })}
                  />
                  {errors.name && <FieldError>{errors.name}</FieldError>}
                </Field>
                <div className="grid min-w-0 gap-1.5">
                  <PeoplePicker
                    avatarChips
                    label="Members"
                    value={draft.members}
                    items={members}
                    onChange={(people) => change({ members: people })}
                    placeholder="Add members..."
                  />
                  {errors.members && <FieldError>{errors.members}</FieldError>}
                </div>
                <ScheduleDate
                  date={draft.day}
                  select={(day) => change({ day })}
                  error={errors.day}
                />
                <div className="grid min-w-0 grid-cols-1 items-start gap-4 sm:grid-cols-2 sm:gap-5">
                  {(["start", "end"] as const).map((key) => (
                    <div key={key} className="grid min-w-0 gap-1.5">
                      <Choice
                        label={key === "start" ? "Start time" : "End time"}
                        value={time12(draft[key])}
                        options={labels}
                        change={(value) => change({ [key]: times[labels.indexOf(value)] })}
                      />
                      {errors[key] && <FieldError>{errors[key]}</FieldError>}
                    </div>
                  ))}
                </div>
                <ScheduleFiles upload={upload} />
                <Field className="min-w-0 gap-1.5" data-invalid={!!errors.link}>
                  <FieldLabel htmlFor={id + "-link"}>Add link</FieldLabel>
                  <InputGroup>
                    <InputGroupInput
                      type="url"
                      id={id + "-link"}
                      value={draft.link}
                      maxLength={2048}
                      autoComplete="off"
                      aria-invalid={!!errors.link}
                      placeholder="Copy paste in here"
                      onChange={(event) => change({ link: event.target.value })}
                    />
                    <InputGroupAddon align="inline-end">
                      <Link />
                    </InputGroupAddon>
                  </InputGroup>
                  {errors.link && <FieldError>{errors.link}</FieldError>}
                </Field>
                <Field className="min-w-0 gap-1.5">
                  <FieldLabel htmlFor={id + "-description"}>Description</FieldLabel>
                  <Textarea
                    id={id + "-description"}
                    placeholder="What will you work on?"
                    value={draft.description}
                    maxLength={1000}
                    className="min-h-16 resize-y"
                    onChange={(event) => change({ description: event.target.value })}
                  />
                </Field>
              </FieldGroup>
              <Separator />
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(max-content,1fr)] gap-5 px-5 py-2.5 max-[350px]:grid-cols-1 max-[350px]:gap-2 max-[350px]:px-3">
                <Button type="button" variant="outline" onClick={() => edit(true)}>
                  Cancel
                </Button>
                <Button type="submit">Create schedule</Button>
              </div>
            </form>
          )}
        </FramePanel>
      </Frame>
    </BookingStage>
  );
}
