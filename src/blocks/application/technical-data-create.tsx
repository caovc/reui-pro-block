import { useState, useRef, useId } from "react";
import { Check, KeyRound, ArrowLeft, ArrowRight } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "@/components/reui/alert";
import { Frame, FrameHeader, FrameTitle, FramePanel } from "@/components/reui/frame";
import {
  Stepper,
  StepperNav,
  StepperItem,
  StepperTrigger,
  StepperIndicator,
  StepperTitle,
  StepperSeparator,
} from "@/components/reui/stepper";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Item, ItemContent, ItemTitle, ItemDescription } from "@/components/ui/item";
import { strataOwner } from "@/templates/workflow/strata-domain";
import { searchStrataSourceProviders } from "@/templates/workflow/strata-source-providers";
import {
  type Connection,
  type Configuration,
  configuration,
  configurationErrors,
  authorization,
} from "./technical-data-model";
import { SearchBox, ProviderIcon } from "./technical-data-fields";
import { Facts } from "./technical-data-overview";
import { ConfigurationFields, ConnectionTest } from "./technical-data-configuration";

function IntegrationCatalog({
  sources,
  selected,
  choose,
}: {
  sources: Connection[];
  selected?: Connection;
  choose: (source: Connection | undefined) => void;
}) {
  const [search, setSearch] = useState("");
  const options = searchStrataSourceProviders(search);
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <SearchBox
        label="Search integrations"
        value={search}
        onChange={(value) => {
          setSearch(value);
          if (
            selected &&
            !searchStrataSourceProviders(value).some(
              (provider) => provider.name === selected.provider,
            )
          )
            choose(undefined);
        }}
      />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {options.map((provider) => {
          const source = sources.find((record) => record.provider === provider.name);
          if (!source) return null;
          return (
            <Item
              size="xs"
              key={provider.id}
              variant="outline"
              asChild
              className="min-w-0 flex-nowrap text-left hover:bg-muted/60 aria-pressed:border-primary aria-pressed:bg-muted max-[390px]:flex-col max-[390px]:items-start"
            >
              <button
                type="button"
                aria-label={provider.name}
                aria-pressed={source.id === selected?.id}
                onClick={() => choose(source)}
              >
                <ProviderIcon source={source} />
                <ItemContent className="min-w-0">
                  <ItemTitle className="max-w-full text-sm wrap-anywhere">
                    {provider.name}
                  </ItemTitle>
                  <ItemDescription className="text-xs wrap-anywhere">
                    {provider.technology}
                  </ItemDescription>
                </ItemContent>
              </button>
            </Item>
          );
        })}
      </div>
      {!options.length && (
        <p role="status" className="text-center text-sm text-muted-foreground">
          No matching integrations
        </p>
      )}
    </div>
  );
}

function DatasetPicker({
  source,
  selected,
  change,
}: {
  source: Connection;
  selected: string[];
  change: (ids: string[]) => void;
}) {
  const all = source.datasets.map(({ id }) => id);
  return (
    <Frame stacked spacing="sm">
      <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2">
        <FrameTitle>
          {selected.length} of {all.length} selected
        </FrameTitle>
        <div className="flex gap-2">
          <Button
            type="button"
            size="xs"
            variant="ghost"
            disabled={selected.length === all.length}
            onClick={() => change(all)}
          >
            Select all
          </Button>
          <Button
            type="button"
            size="xs"
            variant="ghost"
            disabled={!selected.length}
            onClick={() => change([])}
          >
            Clear all
          </Button>
        </div>
      </FrameHeader>
      {source.datasets.map(({ id, name }) => (
        <FramePanel key={id}>
          <label className="flex cursor-pointer items-center gap-3">
            <Checkbox
              aria-label={name}
              checked={selected.includes(id)}
              onCheckedChange={(checked) =>
                change(checked ? [...selected, id] : selected.filter((key) => key !== id))
              }
            />
            <code className="min-w-0 text-sm wrap-anywhere">{name}</code>
          </label>
        </FramePanel>
      ))}
    </Frame>
  );
}

export function NewConnection({ sources, close }: { sources: Connection[]; close: () => void }) {
  const [step, setStep] = useState(1);
  const [source, setSource] = useState<Connection>();
  const [draft, setDraft] = useState<Configuration>();
  const [access, setAccess] = useState(false);
  const [tested, setTested] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [complete, setComplete] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const secretId = useId();

  function choose(record: Connection | undefined) {
    if (source === record) return;
    setSource(record);
    setDraft(
      record
        ? {
            ...configuration(record),
            name: "",
            endpoint: record.category === "Databases" ? "" : record.endpoint,
          }
        : undefined,
    );
    setAccess(false);
    setTested(false);
    setSelected(
      record?.datasets
        .filter((dataset) => dataset.state !== "unlinked")
        .map((dataset) => dataset.id) ?? [],
    );
  }

  const errors = source && draft ? configurationErrors(source, draft, sources, true) : {};
  const auth = source && authorization(source);
  const canTest = !!source && !errors.name && !errors.endpoint && access;
  const canContinue = step === 1 ? !!source : step === 2 ? tested : tested && selected.length > 0;
  function go(next: number) {
    if ((next === 2 && !source) || (next === 3 && !tested)) return;
    setStep(next);
    requestAnimationFrame(() => panel.current?.focus());
  }

  if (complete && source && draft) {
    return (
      <div className="grid gap-4">
        <Alert variant="success" role="status">
          <Check />
          <AlertTitle>Connection created</AlertTitle>
          <AlertDescription>Started a local demo sync with {source.provider}.</AlertDescription>
        </Alert>
        <Frame spacing="sm">
          <FrameHeader>
            <FrameTitle className="wrap-anywhere">{draft.name.trim()}</FrameTitle>
          </FrameHeader>
          <FramePanel>
            <Facts
              items={[
                ["Environment", draft.environment],
                ["Frequency", draft.cadence],
                ["Owner", strataOwner(draft.ownerId)?.name],
                [
                  "Datasets",
                  <ul key="selected">
                    {source.datasets
                      .filter(({ id }) => selected.includes(id))
                      .map(({ id, name }) => (
                        <li key={id}>{name}</li>
                      ))}
                  </ul>,
                ],
              ]}
            />
          </FramePanel>
        </Frame>
        <Button type="button" className="justify-self-end" onClick={close}>
          Done
        </Button>
      </div>
    );
  }
  return (
    <div className="flex min-h-full min-w-0 flex-col gap-5">
      <Stepper
        aria-label="Connection steps"
        value={step}
        onValueChange={go}
        indicators={{ completed: <Check className="size-3.5" /> }}
      >
        <StepperNav>
          {["Source", "Configure", "Datasets"].map((name, index) => (
            <StepperItem
              key={name}
              step={index + 1}
              disabled={index === 1 ? !source : index === 2 && !tested}
            >
              <StepperTrigger
                type="button"
                aria-label={name}
                className="gap-1.5 max-[390px]:flex-col"
              >
                <StepperIndicator>{index + 1}</StepperIndicator>
                <StepperTitle className="max-sm:text-xs">{name}</StepperTitle>
              </StepperTrigger>
              {index !== 2 && <StepperSeparator className="mx-2" />}
            </StepperItem>
          ))}
        </StepperNav>
      </Stepper>
      <div
        ref={panel}
        role="tabpanel"
        tabIndex={-1}
        className="min-w-0 outline-none"
        id={`stepper-panel-${step}`}
        aria-labelledby={`stepper-tab-${step}`}
      >
        {step === 1 && <IntegrationCatalog sources={sources} selected={source} choose={choose} />}
        {source && draft && (
          <div hidden={step !== 2} key={source.id}>
            <div className="grid min-w-0 gap-4">
              <div className="flex items-center gap-2">
                <ProviderIcon source={source} />
                <div>
                  <p className="text-sm font-medium">{source.provider}</p>
                  <p className="text-xs text-muted-foreground">{source.category}</p>
                </div>
              </div>
              <ConfigurationFields
                source={source}
                draft={draft}
                edit={(fields) => {
                  setDraft({ ...draft, ...fields });
                  setTested(false);
                }}
                errors={{
                  name: draft.name ? errors.name : undefined,
                  endpoint: draft.endpoint ? errors.endpoint : undefined,
                }}
              >
                {auth === "OAuth" ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setAccess(!access);
                        setTested(false);
                      }}
                    >
                      <KeyRound />
                      {access ? "Revoke demo access" : `Authorize ${source.provider}`}
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      {access ? "Demo access granted" : "Simulated authorization"}
                    </span>
                  </div>
                ) : (
                  <Field>
                    <FieldLabel htmlFor={secretId}>{auth}</FieldLabel>
                    <Input
                      id={secretId}
                      autoComplete="new-password"
                      type="password"
                      placeholder="Use a demo value only"
                      onChange={(event) => {
                        setAccess(!!event.target.value.trim());
                        setTested(false);
                      }}
                    />
                  </Field>
                )}
              </ConfigurationFields>
              <ConnectionTest
                source={source}
                run={() => setTested(true)}
                result={tested ? "passed" : "idle"}
                disabled={!canTest}
              />
            </div>
          </div>
        )}
        {step === 3 && source && (
          <DatasetPicker source={source} selected={selected} change={setSelected} />
        )}
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-end gap-2 border-t pt-3">
        <span role="status" className="mr-auto text-xs text-muted-foreground max-sm:basis-full">
          {step === 1
            ? source
              ? source.provider
              : "Pick an integration to continue"
            : step === 2
              ? tested
                ? "Ready to choose datasets"
                : "Pass the connection test to continue"
              : `${selected.length} selected`}
        </span>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={step === 1 ? close : () => go(step - 1)}>
            {step === 1 ? (
              "Cancel"
            ) : (
              <>
                <ArrowLeft /> Back
              </>
            )}
          </Button>
          <Button
            type="button"
            disabled={!canContinue}
            onClick={() => (step === 3 ? setComplete(true) : go(step + 1))}
          >
            {step === 3 ? (
              "Create Connection"
            ) : (
              <>
                Continue <ArrowRight />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
