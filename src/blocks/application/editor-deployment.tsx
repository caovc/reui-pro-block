// Free ReUI c-select-8 and c-item-1 (MIT, Keenthemes). The app and
// repository choices are local examples. No deployment endpoint is used.
import { Rocket } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { BlockMeta } from "@/data/types";
import { EntryCard, EntryRow } from "./editor-customer-card";
import { PrefixedInput } from "./editor-customer-inputs";
import { useEntry } from "./editor-customer-state";
import {
  deploymentErrors,
  initialDeployment,
  launchMenus,
  launchPreview,
  launchReceipt,
  type Launch,
  type LaunchMenu,
} from "./editor-deployment-model";

function LaunchSummary({ draft }: { draft: Launch }) {
  const preview = launchPreview(draft);
  return (
    <div className="min-w-0 py-4">
      <section
        aria-label="Launch setup"
        aria-live="polite"
        className="grid min-w-0 grid-cols-1 items-center gap-4 rounded-lg bg-[linear-gradient(154deg,#121447_3%,#42319c_37%,#b563ce_71%,#ffb1bf_100%)] p-4 text-white sm:grid-cols-[minmax(0,1fr)_36%] sm:gap-10 sm:p-5"
      >
        <Item className="min-w-0 flex-nowrap gap-3 border-0 p-0">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/30 bg-white/15">
            <Rocket className="size-4" aria-hidden />
          </span>
          <ItemContent className="min-w-0 gap-0">
            <span className="text-xs font-medium text-white/85">Launch setup</span>
            <ItemTitle className="text-lg leading-6 font-semibold">{preview.title}</ItemTitle>
            <ItemDescription
              className="mt-1 line-clamp-none truncate text-white/85"
              title={preview.description}
            >
              {preview.description}
            </ItemDescription>
          </ItemContent>
        </Item>
        <dl className="grid min-w-0 gap-1 rounded-lg bg-white/95 p-3 text-sm leading-5.5 text-neutral-950 shadow-lg">
          {preview.details.map(({ label, value }) => (
            <div className="flex min-w-0 justify-between gap-2" key={label}>
              <dt className="text-neutral-500">{label}</dt>
              <dd className="truncate font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

function LaunchChoice({
  field,
  id,
  value,
  onChange,
}: {
  field: LaunchMenu;
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const { title, description, options } = launchMenus[field];
  return (
    <EntryRow control={id} title={title} description={description}>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} aria-label={title} className="w-full min-w-0">
          <SelectValue>{value}</SelectValue>
        </SelectTrigger>
        <SelectContent
          position="popper"
          className="reui-reference w-(--radix-select-trigger-width) max-w-[calc(100vw-2rem)]"
        >
          <SelectGroup>
            {options.map(([label, detail], index) => (
              <SelectItem
                value={label}
                key={label}
                aria-labelledby={id + "-label-" + index}
                aria-describedby={id + "-detail-" + index}
                className="min-w-0 whitespace-normal"
              >
                <span className="grid min-w-0 gap-0.5">
                  <span id={id + "-label-" + index} className="font-medium">
                    {label}
                  </span>
                  <span
                    className="text-xs leading-4 text-muted-foreground"
                    id={id + "-detail-" + index}
                  >
                    {detail}
                  </span>
                </span>
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </EntryRow>
  );
}

export default function DeploymentEditor({ block }: { block: BlockMeta }) {
  const { draft, update, restore, input, row, check } = useEntry(
    initialDeployment,
    deploymentErrors,
  );
  function choice(field: LaunchMenu) {
    return (
      <LaunchChoice
        field={field}
        id={input(field).id}
        value={draft[field]}
        onChange={(value) => update({ [field]: value })}
      />
    );
  }
  return (
    <EntryCard
      name={block.name}
      title="New App"
      description="Choose a starter and source for your first release."
      submitLabel="Create App"
      icon={<Rocket />}
      narrowLabel
      delay={1100}
      check={check}
      action={{ cancel: () => restore(initialDeployment) }}
      receipt={launchReceipt(draft)}
    >
      <LaunchSummary draft={draft} />
      <EntryRow
        {...row("brief")}
        title="Launch Brief"
        description="What should the first version do?"
        top
      >
        <Textarea
          {...input("brief")}
          className="min-h-24"
          value={draft.brief}
          onChange={(event) => update({ brief: event.target.value })}
        />
      </EntryRow>
      {choice("starter")}
      {choice("source")}
      <EntryRow {...row("name")} title="App Name" description="The name users will see.">
        <Input
          {...input("name")}
          maxLength={100}
          value={draft.name}
          onChange={(event) => update({ name: event.target.value })}
        />
      </EntryRow>
      <EntryRow {...row("slug")} title="App URL" description="Web address for previews.">
        <PrefixedInput
          {...input("slug")}
          addon="studio.bricklane.test/"
          autoCapitalize="off"
          spellCheck={false}
          value={draft.slug}
          onChange={(event) => update({ slug: event.target.value })}
        />
      </EntryRow>
      {choice("runtime")}
      {choice("region")}
    </EntryCard>
  );
}
