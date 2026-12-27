// The existing ReUI c-combobox-12 picker handles owner chips. Its options,
// the c-switch-1 toggle and every field stay local to this preview.
import { useState } from "react";
import { Building2, Rocket } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { BlockMeta } from "@/data/types";
import { EntryCard, EntryRow } from "./editor-customer-card";
import { DescriptionChoices, PrefixedInput } from "./editor-customer-inputs";
import {
  customerChoices,
  customerErrors,
  customerReceipt,
  customerSummary,
  initialCustomer,
  intents,
  owners,
  type CustomerPlan,
} from "./editor-customer-model";
import { useEntry } from "./editor-customer-state";
import { SpecialtyPicker } from "./editor-profile-fields";
import { Choice } from "./wizard-product-fields";

export default function CustomerEditor({ block }: { block: BlockMeta }) {
  const { draft, update, input, row, check, restore } = useEntry(initialCustomer, customerErrors);
  const [saved, setSaved] = useState<CustomerPlan>();
  return (
    <EntryCard
      name={block.name}
      title="Customer Onboarding"
      description="Plan the first steps for a new workspace."
      badge={<Badge variant="secondary">Draft</Badge>}
      summary={customerSummary(draft)}
      action={{
        save: () => setSaved(draft),
        restore: saved && draft !== saved ? () => restore(saved) : undefined,
      }}
      submitLabel="Create Plan"
      icon={<Rocket />}
      delay={1200}
      check={check}
      receipt={customerReceipt(draft)}
    >
      <EntryRow
        {...row("company")}
        title="Company Name"
        description="Name on the customer account."
      >
        <PrefixedInput
          {...input("company")}
          addon={<Building2 />}
          maxLength={100}
          value={draft.company}
          onChange={(event) => update({ company: event.target.value })}
        />
      </EntryRow>
      <EntryRow
        {...row("slug")}
        title="Workspace URL"
        description="Short address for the workspace."
      >
        <PrefixedInput
          {...input("slug")}
          addon="app.bricklane.test/"
          autoCapitalize="off"
          spellCheck={false}
          value={draft.slug}
          onChange={(event) => update({ slug: event.target.value })}
        />
      </EntryRow>
      <EntryRow title="Intent" description="What should the team do first?" top>
        <DescriptionChoices
          label="Intent"
          value={draft.intent}
          options={intents}
          onChange={(intent) => update({ intent })}
        />
      </EntryRow>
      {customerChoices.map(({ key, title, description, items }) => (
        <EntryRow key={key} {...row(key)} title={title} description={description}>
          <Choice
            id={input(key).id}
            label={title}
            value={draft[key]}
            items={[...items]}
            onChange={(value) => update({ [key]: value })}
          />
        </EntryRow>
      ))}
      <EntryRow {...row("owners")} title="Owners" description="People leading the setup.">
        <SpecialtyPicker
          {...input("owners")}
          items={owners}
          value={draft.owners}
          label="Owners"
          placeholder="Add owner"
          empty="No matching owners."
          onChange={(owners) => update({ owners })}
        />
      </EntryRow>
      <EntryRow
        {...row("samples")}
        title="Include Sample Data"
        description="Add examples before importing."
      >
        <Switch
          {...input("samples")}
          aria-label="Include Sample Data"
          checked={draft.samples}
          onCheckedChange={(samples) => update({ samples })}
        />
      </EntryRow>
      <EntryRow {...row("notes")} title="Setup Notes" description="Details for the setup team." top>
        <Textarea
          {...input("notes")}
          className="min-h-20"
          value={draft.notes}
          onChange={(event) => update({ notes: event.target.value })}
        />
      </EntryRow>
    </EntryCard>
  );
}
