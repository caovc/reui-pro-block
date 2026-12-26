import { CheckCircle2, Info, Plus, Trash2 } from "lucide-react";
import { useRef } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";
import { WizardFrame } from "./wizard-vendor-frame";
import { useLocalWizard } from "./wizard-vendor-flow";
import {
  categories,
  countries,
  documents,
  newVendor,
  vendorIssue,
  type Owner,
  type Vendor,
} from "./wizard-vendor-model";

const steps = [
  { title: "Company Details", hint: "Company and location." },
  { title: "Compliance", hint: "Owners and tax IDs." },
  { title: "Submit", hint: "Review and submit." },
];

function Hint({ label, text }: { label: string; text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        type="button"
        aria-label={label + " hint"}
        className="rounded-full text-muted-foreground focus-visible:ring-2"
      >
        <Info className="size-3.5" />
      </TooltipTrigger>
      <TooltipContent className="max-w-56">{text}</TooltipContent>
    </Tooltip>
  );
}

function VendorSummary({ draft }: { draft: Vendor }) {
  const sections = [
    {
      title: "Vendor",
      rows: [
        ["Company", draft.company.trim() || "Missing"],
        ["Category", draft.category],
        ["Country", draft.country],
      ],
    },
    {
      title: "Compliance",
      rows: [
        ["Tax/VAT", draft.taxId.trim() || "Missing"],
        ["Owners", String(draft.owners.length)],
        ["Status", vendorIssue(draft, 2) ? "Needs review" : "Reviewed"],
      ],
    },
  ];
  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
      {sections.map(({ title, rows }) => (
        <section key={title} className="min-w-0 space-y-3 rounded-lg border p-4">
          <h3 className="font-semibold">{title}</h3>
          <dl className="space-y-2.5">
            {rows.map(([label, value]) => (
              <div key={label} className="flex justify-between gap-2">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="min-w-0 text-right font-medium wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

export default function VendorOnboarding({ block }: { block: BlockMeta }) {
  const { draft, update, field, focusField, flow } = useLocalWizard(newVendor, vendorIssue, 2, 900);
  const nextId = useRef(3);
  const done = flow.status === "complete";

  function addOwner() {
    const id = nextId.current++;
    update({
      owners: [...draft.owners, { id, name: "", address: "", share: "" }],
      reviewed: false,
    });
    focusField("name-" + id);
  }

  function removeOwner(index: number) {
    const owners = draft.owners.filter((_, i) => i !== index);
    update({ owners, reviewed: false });
    const next = owners[index] ?? owners[index - 1];
    focusField(next ? "name-" + next.id : "add");
  }

  function editOwner(id: number, patch: Partial<Owner>) {
    update({
      owners: draft.owners.map((owner) => (owner.id === id ? { ...owner, ...patch } : owner)),
      reviewed: false,
    });
  }

  function choose(key: "category" | "country", label: string, choices: string[]) {
    return (
      <Field className="min-w-0">
        <FieldLabel htmlFor={field(key).id}>{label}</FieldLabel>
        <Select value={draft[key]} onValueChange={(value) => update({ [key]: value })}>
          <SelectTrigger className="w-full min-w-0" {...field(key)} aria-label={label}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {choices.map((choice) => (
              <SelectItem key={choice} value={choice}>
                {choice}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    );
  }

  function record(key: "taxId" | "incorporated", label: string, placeholder: string, hint: string) {
    return (
      <Field className="min-w-0">
        <div className="flex items-center gap-2">
          <FieldLabel htmlFor={field(key).id}>
            {label}
            <span aria-hidden className="text-destructive">
              *
            </span>
          </FieldLabel>
          <Hint label={label} text={hint} />
        </div>
        <Input
          {...field(key)}
          required
          placeholder={placeholder}
          maxLength={key === "taxId" ? 32 : 10}
          value={draft[key]}
          onChange={(event) => update({ [key]: event.target.value })}
        />
      </Field>
    );
  }

  return (
    <TooltipProvider>
      <WizardFrame
        name={block.name}
        title="Procurement Vendor Setup"
        description={
          <span className="flex flex-wrap items-center gap-x-1.5">
            <span>VEN-4182</span>
            <span aria-hidden className="size-1 rounded-full bg-muted-foreground/60" />
            {draft.category}
          </span>
        }
        badge={
          <Badge variant={done ? "success-light" : "warning-light"}>
            {done ? "Submitted" : "Review file"}
          </Badge>
        }
        steps={steps}
        flow={flow}
        resetLabel="Reset demo"
        submitLabel="Submit"
      >
        <div className="grid min-w-0 grid-cols-1 gap-6">
          {done ? (
            <>
              <Alert variant="success" role="status">
                <CheckCircle2 />
                <AlertTitle>Vendor submitted</AlertTitle>
                <AlertDescription>
                  Local review complete. No information left this page.
                </AlertDescription>
              </Alert>
              <VendorSummary draft={draft} />
            </>
          ) : (
            <>
              <header className="space-y-1">
                <h2 className="text-base font-semibold">{steps[flow.step - 1].title}</h2>
                <p className="text-muted-foreground">
                  {flow.step === 1
                    ? "Use a fictional company for this demo."
                    : flow.step === 2
                      ? "Confirm ownership and tax records using fictional details."
                      : "Review files and confirm."}
                </p>
              </header>
              {flow.step === 1 ? (
                <div className="grid min-w-0 gap-5 sm:grid-cols-2">
                  <Field className="col-span-full">
                    <FieldLabel htmlFor={field("company").id}>Company name</FieldLabel>
                    <Input
                      {...field("company")}
                      required
                      value={draft.company}
                      maxLength={96}
                      onChange={(event) => update({ company: event.target.value })}
                    />
                  </Field>
                  {choose("category", "Category", categories)}
                  {choose("country", "Country", countries)}
                </div>
              ) : flow.step === 2 ? (
                <div className="grid min-w-0 grid-cols-1 gap-5">
                  <div className="grid min-w-0 grid-cols-1 gap-2">
                    {draft.owners.map((owner, index) => (
                      <div
                        key={owner.id}
                        className="grid min-w-0 grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_1.2fr_5rem_2rem]"
                      >
                        {(["name", "address", "share"] as const).map((key) => (
                          <Input
                            key={key}
                            {...field(key + "-" + owner.id)}
                            aria-label={"Owner " + (index + 1) + " " + key}
                            placeholder={
                              key === "name"
                                ? "Owner full name"
                                : key === "address"
                                  ? "Registered address"
                                  : "Share"
                            }
                            required
                            maxLength={key === "share" ? 10 : 128}
                            inputMode={key === "share" ? "decimal" : "text"}
                            value={owner[key]}
                            onChange={(event) => editOwner(owner.id, { [key]: event.target.value })}
                          />
                        ))}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={"Remove owner " + (index + 1)}
                          className="text-muted-foreground"
                          onClick={() => removeOwner(index)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    ))}
                    <Button
                      {...field("add")}
                      type="button"
                      variant="outline"
                      className="mt-1 justify-self-end"
                      onClick={addOwner}
                    >
                      <Plus />
                      Add owner
                    </Button>
                  </div>
                  <div className="grid min-w-0 gap-5 sm:grid-cols-2">
                    {record(
                      "taxId",
                      "Tax/VAT ID",
                      "Enter tax number",
                      "Use a fictional identifier such as DEMO-4182.",
                    )}
                    {record(
                      "incorporated",
                      "Date Incorporated",
                      "MM/DD/YYYY",
                      "Enter a date on or before today.",
                    )}
                  </div>
                  <Field orientation="horizontal" className="gap-3">
                    <Checkbox
                      {...field("reviewed")}
                      aria-label="Ownership reviewed"
                      checked={draft.reviewed}
                      onCheckedChange={(checked) => update({ reviewed: checked === true })}
                    />
                    <FieldContent>
                      <FieldLabel htmlFor={field("reviewed").id}>Ownership reviewed</FieldLabel>
                      <FieldDescription>Records match company documents.</FieldDescription>
                    </FieldContent>
                  </Field>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">Required Documents</h3>
                      <Hint
                        label="Required Documents"
                        text="Mark at least two files already received. No uploads are required."
                      />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {documents.map(({ id, name, note }) => (
                        <FieldLabel key={id} htmlFor={field(id).id} className="w-full">
                          <Field orientation="horizontal">
                            <Checkbox
                              {...field(id)}
                              aria-label={name}
                              disabled={flow.status === "pending"}
                              checked={draft.received.includes(id)}
                              onCheckedChange={(checked) =>
                                update({
                                  received: checked
                                    ? [...draft.received, id]
                                    : draft.received.filter((item) => item !== id),
                                })
                              }
                            />
                            <FieldContent>
                              <FieldTitle>{name}</FieldTitle>
                              <FieldDescription>{note}</FieldDescription>
                            </FieldContent>
                          </Field>
                        </FieldLabel>
                      ))}
                    </div>
                  </div>
                  <Field>
                    <FieldLabel htmlFor={field("notes").id}>Reviewer Notes</FieldLabel>
                    <Textarea
                      {...field("notes")}
                      maxLength={600}
                      value={draft.notes}
                      className="min-h-24 resize-y"
                      onChange={(event) => update({ notes: event.target.value })}
                    />
                  </Field>
                  <VendorSummary draft={draft} />
                </>
              )}
            </>
          )}
        </div>
      </WizardFrame>
    </TooltipProvider>
  );
}
