import { useId, useRef, useState } from "react";
import { Check, Clock, Flag, Goal, Users } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { useIsMobile } from "@/hooks/use-mobile";
import { EntryStatusPicker } from "./dialog-variants/workspace-final/free/status-picker";
import { EntryPriorityPicker } from "./dialog-variants/workspace-final/free/priority-picker";
import { EntryAssigneePicker } from "./dialog-variants/workspace-final/free/assignee-picker";
import { EntryLabelsPicker } from "./dialog-variants/workspace-final/free/labels-picker";
import {
  EntryDatePicker,
  type DateSelectionValue,
} from "./dialog-variants/workspace-final/free/date-picker";
import { ProjectMembersPicker } from "./dialog-variants/workspace/free/members-picker";
import { PropertyPicker, QuickTips, type EditSheetProps } from "./sheet-edit-shared";

const milestones = ["No milestone", "Discovery", "Design review", "Pilot release", "Launch"];
const pickerLabels = {
  status: "Select project status",
  priority: "Select project priority",
  lead: "Select project lead",
  members: "Select project members",
  milestone: "Select project milestone",
  target: "Select target date",
  labels: "Select project labels",
};
const tips = [
  {
    icon: <Goal className="size-4 text-info" />,
    hint: "Describe the result in one sentence.",
    detail:
      "Use the project name to explain what will change. Put the constraints and links in the brief.",
  },
  {
    icon: <Users className="size-4 text-success" />,
    hint: "Choose a lead to coordinate reviews.",
    detail: "The lead owns the outcome. Use Members to add the people who will work on it.",
  },
  {
    icon: <Clock className="size-4 text-warning" />,
    hint: "Tie the target date to a milestone.",
    detail:
      "Choose a preset relative to today, or pick a date on the calendar. No date clears the target.",
  },
];

function freshProject() {
  return {
    name: "",
    description: "",
    status: "planned",
    priority: "none",
    lead: "none",
    members: [] as string[],
    labels: [] as string[],
    target: null as DateSelectionValue,
    milestone: milestones[0],
  };
}

export default function ProjectSheet({ onClose, surface }: EditSheetProps) {
  const prefix = useId();
  const nameInput = useRef<HTMLInputElement>(null);
  const [started, setStarted] = useState(() => new Date());
  const narrow = useIsMobile();
  const [project, setProject] = useState(freshProject);
  const [created, setCreated] = useState(false);
  const valid = !!project.name.trim();
  const invalid = !!project.name && !valid;
  function edit(change: Partial<typeof project>) {
    setProject((current) => ({ ...current, ...change }));
  }
  const common = {
    portalContainer: surface ?? undefined,
    contentClassName: "w-60 min-w-0 max-w-[min(var(--available-width),calc(100vw-3rem))]",
  };
  function reset() {
    setCreated(false);
    setStarted(new Date());
    setProject(freshProject());
    requestAnimationFrame(() => nameInput.current?.focus());
  }
  return (
    <form
      className="flex min-h-0 min-w-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid || created) return;
        edit({ name: project.name.trim(), description: project.description.trim() });
        setCreated(true);
      }}
    >
      <ScrollArea className="min-h-0 min-w-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:block!">
        <div className="grid min-w-0 grid-cols-1 gap-7 p-4 sm:p-5">
          {created && (
            <Alert role="status" variant="success">
              <Check />
              <AlertTitle>Project created</AlertTitle>
              <AlertDescription className="wrap-anywhere">
                {project.name} was created in this preview.
              </AlertDescription>
            </Alert>
          )}
          <fieldset disabled={created} className="grid min-w-0 grid-cols-1 gap-4">
            <legend className="sr-only">Project details</legend>
            <div className="grid gap-1">
              <Field className="gap-1">
                <FieldLabel htmlFor={prefix + "name"} className="sr-only">
                  Project name
                </FieldLabel>
                <Input
                  ref={nameInput}
                  id={prefix + "name"}
                  value={project.name}
                  placeholder="Project name"
                  maxLength={100}
                  className="h-10 border-transparent bg-transparent px-1 text-xl font-semibold shadow-none md:text-xl dark:bg-transparent"
                  onChange={(event) => edit({ name: event.target.value })}
                  aria-invalid={invalid}
                  aria-describedby={invalid ? prefix + "name-error" : undefined}
                />
                {invalid && (
                  <FieldError id={prefix + "name-error"}>Enter a project name.</FieldError>
                )}
              </Field>
              <Field>
                <FieldLabel htmlFor={prefix + "brief"} className="sr-only">
                  Project description
                </FieldLabel>
                <Textarea
                  id={prefix + "brief"}
                  value={project.description}
                  placeholder="Write a project brief or collect ideas…"
                  rows={3}
                  maxLength={4000}
                  className="max-h-60 min-h-16 resize-none border-transparent bg-transparent px-1 shadow-none dark:bg-transparent"
                  onChange={(event) => edit({ description: event.target.value })}
                />
              </Field>
            </div>
            <div className="flex min-w-0 flex-wrap gap-2 [&_[data-slot=combobox-trigger]]:h-7 [&_[data-slot=combobox-trigger]]:max-w-full [&_[data-slot=combobox-trigger]]:gap-2 [&_[data-slot=combobox-trigger]]:px-2.5 [&_[data-slot=combobox-trigger]]:text-xs [&_[data-slot=combobox-trigger]]:font-normal [&_[data-slot=field]]:w-auto [&_[data-slot=field]]:max-w-full">
              {Object.entries(pickerLabels).map(([key, label]) => (
                <FieldLabel className="sr-only" key={key} htmlFor={prefix + key}>
                  {label}
                </FieldLabel>
              ))}
              <EntryStatusPicker
                {...common}
                id={prefix + "status"}
                value={project.status}
                onChange={(status) => edit({ status })}
              />
              <EntryPriorityPicker
                {...common}
                id={prefix + "priority"}
                value={project.priority}
                onChange={(priority) => edit({ priority })}
              />
              <EntryAssigneePicker
                {...common}
                id={prefix + "lead"}
                value={project.lead}
                onChange={(lead) => edit({ lead })}
              />
              <ProjectMembersPicker
                {...common}
                id={prefix + "members"}
                value={project.members}
                onChange={(members) => edit({ members })}
              />
              <PropertyPicker
                options={milestones}
                icon={<Flag className="size-4" />}
                placeholder="Find milestone"
                {...common}
                id={prefix + "milestone"}
                value={project.milestone}
                change={(milestone) => edit({ milestone })}
              />
              <EntryDatePicker
                {...common}
                id={prefix + "target"}
                value={project.target}
                placeholder="Set target date"
                numberOfMonths={narrow ? 1 : 2}
                contentClassName="w-72 min-w-0 max-w-[min(var(--available-width),calc(100vw-3rem))]"
                referenceNow={started}
                onValueChange={(target) => edit({ target })}
              />
              <EntryLabelsPicker
                {...common}
                id={prefix + "labels"}
                value={project.labels}
                placeholder="Add labels"
                onChange={(labels) => edit({ labels })}
              />
            </div>
          </fieldset>
          <QuickTips title="Project planning guide" tips={tips} />
        </div>
      </ScrollArea>
      <footer className="grid shrink-0 gap-2 border-t p-4">
        {created ? (
          <Button type="button" onClick={reset}>
            Create another
          </Button>
        ) : (
          <Button type="submit" disabled={!valid}>
            Create project
          </Button>
        )}
        <Button type="button" variant="outline" aria-label="Close project" onClick={onClose}>
          Close
        </Button>
      </footer>
    </form>
  );
}
