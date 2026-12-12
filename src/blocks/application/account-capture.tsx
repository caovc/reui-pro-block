import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { SaveIcon } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import "../reference.css";

const captureChoices = [
  {
    key: "mode",
    name: "Capture Mode",
    description: "Choose when recording begins.",
    options: [
      {
        name: "External Meetings",
        help: "Start when someone outside your workspace joins the call.",
      },
      {
        name: "Priority Calls",
        help: "Record calls marked for renewal, escalation or deal review.",
      },
      { name: "Manual Only", help: "Give the host control over when to start recording." },
    ],
  },
  {
    key: "consent",
    name: "Consent Notice",
    description: "Choose how attendees are notified.",
    options: [
      { name: "Host Prompt", help: "Ask the host to acknowledge the notice before recording." },
      { name: "Always Notify", help: "Automatically display a recording notice to everyone." },
      { name: "Manual Notice", help: "Let the host decide when to share the notice." },
    ],
  },
  {
    key: "template",
    name: "Notes Template",
    description: "Choose a format for meeting notes.",
    options: [
      { name: "Customer Summary", help: "Collect key decisions, obstacles and next steps." },
      { name: "Sales Review", help: "Track buyer interest, deal risks and the next action." },
      { name: "Support Note", help: "Record the issue, its resolution and customer feedback." },
    ],
  },
] as const;
const outputFields = [
  { name: "Summary", help: "A brief recap for the meeting record." },
  { name: "Action Items", help: "Owners, due dates and agreed actions." },
  { name: "CRM Note", help: "A customer account update to add to the activity timeline." },
];
const sharingOptions = [
  { key: "share", name: "Auto Share", description: "Share the draft with call owners." },
  { key: "transcript", name: "Transcript", description: "Include a copy of the full transcript." },
] as const;
const defaults = {
  mode: "External Meetings",
  consent: "Host Prompt",
  template: "Customer Summary",
  outputs: Object.fromEntries(outputFields.map(({ name }) => [name, true])),
  prompt:
    "Summarize the customer's goals, open risks and next steps. List any commitments the team made.",
  share: true,
  transcript: false,
};

function CaptureRow({
  id,
  name,
  description,
  group,
  children,
}: {
  id: string;
  name: string;
  description: string;
  group?: boolean;
  children: ReactNode;
}) {
  return (
    <Field className="grid min-w-0 grid-cols-1 items-start gap-2.5 border-b border-dashed py-4 last:border-b-0 sm:grid-cols-[minmax(0,0.56fr)_minmax(0,1fr)] sm:gap-4">
      <div className="min-w-0">
        {group ? (
          <FieldTitle id={`${id}-name`} className="leading-snug">
            {name}
          </FieldTitle>
        ) : (
          <FieldLabel htmlFor={id} id={`${id}-name`}>
            {name}
          </FieldLabel>
        )}
        <FieldDescription id={`${id}-help`} className="leading-5">
          {description}
        </FieldDescription>
      </div>
      <div className="min-w-0 sm:self-center">{children}</div>
    </Field>
  );
}

export default function AccountCapture() {
  const id = useId();
  const [draft, setDraft] = useState(defaults);
  const [saved, setSaved] = useState<typeof defaults>();
  const [saving, setSaving] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const outputCount = Object.values(draft.outputs).filter(Boolean).length;

  return (
    <div className="reui-reference p-4 md:p-12">
      <Card
        role="region"
        aria-label="Meeting capture settings"
        className="mx-auto w-full max-w-3xl gap-0 py-0"
      >
        <CardHeader className="flex flex-row items-center justify-between gap-4 px-5 py-4 sm:px-6">
          <div className="min-w-0 space-y-0.5">
            <CardTitle role="heading" aria-level={2} className="leading-6">
              Meeting Capture
            </CardTitle>
            <CardDescription className="leading-5">
              Set recording defaults and note templates for customer calls.
            </CardDescription>
          </div>
          <Badge variant="success-light">Review Ready</Badge>
        </CardHeader>
        <Separator />
        <form
          aria-label="Meeting capture profile"
          aria-busy={saving}
          onReset={(event) => {
            event.preventDefault();
            if (!saving) setDraft(defaults);
          }}
          onSubmit={(event) => {
            event.preventDefault();
            if (timer.current !== undefined) return;
            setSaving(true);
            timer.current = window.setTimeout(() => {
              timer.current = undefined;
              setSaved(draft);
              setSaving(false);
              toast.success("Meeting capture settings saved", {
                position: window.matchMedia("(max-width: 639px)").matches
                  ? "top-center"
                  : undefined,
              });
            }, 1200);
          }}
        >
          <CardContent className="px-5 sm:px-6">
            <fieldset disabled={saving} className="min-w-0">
              <FieldGroup className="gap-0">
                {captureChoices.map(({ key, name, description, options }) => {
                  const fieldId = `${id}-${key}`;
                  return (
                    <CaptureRow key={key} id={fieldId} name={name} description={description}>
                      <Select
                        value={draft[key]}
                        disabled={saving}
                        onValueChange={(value) =>
                          setDraft((current) => ({ ...current, [key]: value }))
                        }
                      >
                        <SelectTrigger
                          id={fieldId}
                          aria-labelledby={`${fieldId}-name`}
                          aria-describedby={`${fieldId}-help`}
                          className="w-full min-w-0"
                        >
                          <SelectValue>{draft[key]}</SelectValue>
                        </SelectTrigger>
                        <SelectContent
                          className="reui-reference w-(--radix-select-trigger-width) max-w-[calc(100vw-2rem)]"
                          position="popper"
                          align="start"
                        >
                          <SelectGroup>
                            {options.map((option, index) => {
                              const optionId = `${fieldId}-option-${index}`;
                              return (
                                <SelectItem
                                  key={option.name}
                                  value={option.name}
                                  textValue={option.name}
                                  aria-labelledby={optionId}
                                  aria-describedby={`${optionId}-help`}
                                >
                                  <span className="grid gap-0.5 py-1 text-left whitespace-normal">
                                    <span id={optionId} className="font-medium">
                                      {option.name}
                                    </span>
                                    <span
                                      id={`${optionId}-help`}
                                      className="text-xs text-muted-foreground"
                                    >
                                      {option.help}
                                    </span>
                                  </span>
                                </SelectItem>
                              );
                            })}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </CaptureRow>
                  );
                })}
                <CaptureRow
                  id={`${id}-outputs`}
                  name="Output Fields"
                  description="Choose what goes in each note."
                  group
                >
                  <div role="group" aria-labelledby={`${id}-outputs-name`} className="grid gap-2">
                    {outputFields.map((output, index) => {
                      const fieldId = `${id}-output-${index}`;
                      return (
                        <div key={output.name} className="flex items-start gap-3">
                          <Checkbox
                            id={fieldId}
                            aria-labelledby={`${fieldId}-name`}
                            aria-describedby={`${fieldId}-help`}
                            className="mt-0.5"
                            checked={draft.outputs[output.name]}
                            disabled={saving}
                            onCheckedChange={(checked) =>
                              setDraft((current) => ({
                                ...current,
                                outputs: { ...current.outputs, [output.name]: checked === true },
                              }))
                            }
                          />
                          <div className="min-w-0">
                            <FieldLabel htmlFor={fieldId} id={`${fieldId}-name`}>
                              {output.name}
                            </FieldLabel>
                            <FieldDescription id={`${fieldId}-help`} className="leading-5">
                              {output.help}
                            </FieldDescription>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CaptureRow>
                <CaptureRow
                  id={`${id}-prompt`}
                  name="Prompt"
                  description="Guide how the note is written."
                >
                  <Textarea
                    id={`${id}-prompt`}
                    aria-describedby={`${id}-prompt-help`}
                    className="min-h-24 resize-y"
                    rows={3}
                    value={draft.prompt}
                    onChange={(event) => {
                      const prompt = event.target.value;
                      setDraft((current) => ({ ...current, prompt }));
                    }}
                  />
                </CaptureRow>
                {sharingOptions.map(({ key, name, description }) => (
                  <CaptureRow key={key} id={`${id}-${key}`} name={name} description={description}>
                    <Switch
                      id={`${id}-${key}`}
                      aria-labelledby={`${id}-${key}-name`}
                      aria-describedby={`${id}-${key}-help`}
                      checked={draft[key]}
                      disabled={saving}
                      onCheckedChange={(checked) =>
                        setDraft((current) => ({ ...current, [key]: checked }))
                      }
                    />
                  </CaptureRow>
                ))}
              </FieldGroup>
            </fieldset>
          </CardContent>
          <CardFooter className="flex justify-end gap-2 px-5 py-4 sm:px-6">
            <span className="mr-auto hidden text-sm text-muted-foreground sm:block">
              {draft.mode} / {draft.template} / {outputCount}{" "}
              {outputCount === 1 ? "output" : "outputs"}
            </span>
            <span role="status" className="sr-only">
              {saving ? "Saving" : saved === draft ? "Saved" : ""}
            </span>
            <Button type="reset" variant="outline" disabled={saving}>
              Reset
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? (
                <Spinner data-icon="inline-start" aria-hidden="true" />
              ) : (
                <SaveIcon data-icon="inline-start" aria-hidden="true" />
              )}
              {saving ? "Saving" : "Save Settings"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
