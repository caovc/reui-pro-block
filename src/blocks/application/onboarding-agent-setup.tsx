// ReUI c-radio-group-17 (MIT, Keenthemes) with controlled selection, compact
// cards and original Lucide illustrations. The setup checklist composes the
// free Frame, Code Block and dialog examples around local-only sample data.
import { useState } from "react";
import {
  Box,
  Braces,
  Check,
  ChevronRight,
  CircleCheck,
  CodeXml,
  ExternalLink,
  Info,
  Puzzle,
  Sparkles,
  SquareTerminal,
  Terminal,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockCopyButton,
} from "@/components/reui/code-block/code-block";
import { Frame, FrameHeader, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogClose, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldContent, FieldLabel, FieldTitle } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { DialogSurface } from "./dialog-variants/first-run/free/dialog-surface";
import {
  assistants,
  previewFor,
  sampleChecklist,
  updateChecklist,
  type AgentChecklist,
  type AgentPreview,
  type Checklists,
} from "./onboarding-agent-model";
import { OnboardingSuccess, type OnboardingFlow } from "./onboarding-shared";
import { OnboardingPanel } from "./onboarding-steps";

const artwork = {
  claude: { Icon: Braces, tone: "text-orange-500" },
  opencode: { Icon: CodeXml, tone: "text-muted-foreground" },
  openclaw: { Icon: Puzzle, tone: "text-rose-500" },
  gemini: { Icon: Sparkles, tone: "text-blue-500" },
  cursor: { Icon: Box, tone: "text-foreground" },
  codex: { Icon: SquareTerminal, tone: "text-foreground" },
};

function AgentPicker({ flow }: { flow: OnboardingFlow }) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-2">
      <FieldTitle>Select one</FieldTitle>
      <RadioGroup
        aria-label="Choose your agent"
        value={flow.values.agent}
        onValueChange={(agent) => flow.patch({ agent })}
        className="min-w-0 grid-cols-2 gap-2 pr-2 sm:grid-cols-3"
      >
        {assistants.map(({ id, name }) => {
          const { Icon, tone } = artwork[id];
          const selected = flow.values.agent === id;
          const option = flow.uid + "-" + id;
          return (
            <FieldLabel
              key={id}
              htmlFor={option}
              title={name}
              className="relative h-12 w-full min-w-0 cursor-pointer dark:bg-muted/35"
            >
              <Field orientation="horizontal" className="min-w-0 gap-1.5 max-[370px]:px-1.5">
                <RadioGroupItem
                  id={option}
                  aria-label={name}
                  value={id}
                  data-onboarding-agent={selected ? "" : undefined}
                  className="absolute inset-0 z-10 aspect-auto size-full cursor-pointer opacity-0 after:inset-0"
                />
                <Icon className={cn("size-4.5 shrink-0 max-[350px]:size-3.5", tone)} />
                <FieldContent className="min-w-0">
                  <FieldTitle className="block w-full text-balance leading-tight max-[370px]:text-xs">
                    {name}
                  </FieldTitle>
                </FieldContent>
                {selected && (
                  <span className="absolute -top-2 -right-2 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground ring-2 ring-background">
                    <Check aria-hidden className="size-3" />
                  </span>
                )}
              </Field>
            </FieldLabel>
          );
        })}
      </RadioGroup>
    </div>
  );
}

function Hint({ label, content }: { label: string; content: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        type="button"
        aria-label={label + " details"}
        className="rounded-full text-muted-foreground focus-visible:ring-2"
      >
        <Info className="size-3.5" />
      </TooltipTrigger>
      <TooltipContent className="max-w-60">{content}</TooltipContent>
    </Tooltip>
  );
}

function Example({ text, label = "Copy command" }: { text: string; label?: string }) {
  const [manual, setManual] = useState(false);
  return (
    <div className="min-w-0 space-y-2">
      <CodeBlock
        code={text}
        label="Local setup example"
        wrap
        highlight={false}
        variant="ghost"
        className="dark min-w-0 flex-row items-center rounded-lg border border-white/10 bg-neutral-950 pr-2 text-neutral-100 [--code-block-font-size:0.75rem] [--code-block-line-height:1.25rem] [--code-block-padding:0.625rem] [&_[data-slot=code-block-content]]:flex-1"
      >
        <CodeBlockContent />
        <CodeBlockCopyButton
          labels={{ copy: label }}
          position="inline"
          size="icon-sm"
          className="text-neutral-300 hover:bg-neutral-800 hover:text-white"
          onClickCapture={() => {
            if (!navigator.clipboard?.writeText) setManual(true);
          }}
          onCopy={() => setManual(false)}
          onCopyError={() => setManual(true)}
        />
      </CodeBlock>
      {manual && (
        <p role="alert" className="text-xs">
          Clipboard unavailable. Select the example and copy it manually.
        </p>
      )}
    </div>
  );
}

type PreviewProps = { agent: AgentPreview; dark: boolean };

function Guide({
  agent,
  dark,
  label,
}: PreviewProps & { label: "Docs" | "GitHub" | "Open API Keys" }) {
  const key = label === "Open API Keys";
  const repo = label === "GitHub";
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          size="sm"
          variant={key ? "outline" : "ghost"}
          className={cn(!key && "gap-1", !dark && !key && "px-1 text-sm")}
        >
          {label}
          <ExternalLink />
        </Button>
      </DialogTrigger>
      <DialogSurface
        id={dark ? 8 : 6}
        className={cn(
          "[&_.refined-dialog-header]:p-4 [&_.refined-dialog-body]:px-4 [&_.refined-dialog-footer]:p-4",
          dark && "dark",
        )}
        title={key ? "Demo API keys" : agent.name + (repo ? " repository preview" : " setup guide")}
        description={
          key
            ? "This example has no account access."
            : "Local preview for " + agent.name + ". No service is connected."
        }
        footer={
          <DialogClose asChild>
            <Button type="button">Done</Button>
          </DialogClose>
        }
      >
        {key ? (
          <Example text={agent.key} label="Copy demo key" />
        ) : repo ? (
          <div className="space-y-3">
            <p className="font-mono text-xs wrap-anywhere">bricklane-demo/{agent.id}/README.md</p>
            <p>
              Example plugin for {agent.context}. Its sample setup is a comment and does not run an
              installer.
            </p>
            <Example text={agent.setup[2].example} />
          </div>
        ) : (
          <ol className="list-decimal space-y-2 pl-5">
            <li>Review the example key for {agent.name}.</li>
            <li>Inspect the environment setting. It uses a demonstration value only.</li>
            <li>Copy the sample installation comment and tick the item when reviewed.</li>
          </ol>
        )}
      </DialogSurface>
    </Dialog>
  );
}
function AgentDetails({ agent, dark, complete }: PreviewProps & { complete: boolean }) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-wrap items-start gap-x-2.5 gap-y-4",
        dark && "rounded-lg border p-4",
      )}
    >
      <span
        className={cn(
          "grid shrink-0 place-items-center rounded-lg bg-neutral-950 text-white dark:border dark:bg-muted/60",
          dark ? "size-10" : "size-7",
        )}
      >
        <Terminal className="size-4" />
      </span>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold">{agent.name}</p>
          {dark && (
            <Badge size="sm" variant="success-light">
              {complete ? "Reviewed" : "Demo mode"}
            </Badge>
          )}
          <Hint
            label={agent.name + " memory"}
            content="This checklist only simulates a setup. Nothing is written to your device."
          />
        </div>
        <p className="text-muted-foreground">Preview shared context for {agent.context}.</p>
      </div>
      <div className={cn("flex flex-wrap gap-2", dark ? "w-full" : "max-sm:w-full")}>
        <Guide agent={agent} dark={dark} label="Docs" />
        <Guide agent={agent} dark={dark} label="GitHub" />
      </div>
    </div>
  );
}

type ChecklistProps = PreviewProps & {
  state: AgentChecklist;
  change: (patch: Parameters<typeof updateChecklist>[2]) => void;
};

function Checklist({ agent, dark, state, change }: ChecklistProps) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-2">
      {agent.setup.map(({ label, hint, example }, index) => {
        const checked = state.checked[index];
        const open = state.open === index;
        return (
          <Collapsible
            key={label}
            open={open}
            onOpenChange={(next) => change({ open: next ? index : null })}
          >
            <Frame className={cn("gap-0 rounded-xl p-0", dark && !open && "bg-background")}>
              <FrameHeader className="flex-row items-center gap-2 px-3 py-0">
                <span className="relative flex shrink-0">
                  <Checkbox
                    checked={checked}
                    aria-label={"Reviewed " + label}
                    onCheckedChange={(next) => change({ item: index, checked: next === true })}
                    className="size-5 cursor-pointer rounded-full after:inset-0 data-checked:border-success data-checked:bg-success data-checked:text-white [&[aria-checked=true]]:border-success [&[aria-checked=true]]:bg-success"
                  />
                  {!checked && (
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 grid place-items-center text-xs font-medium"
                    >
                      {index + 1}
                    </span>
                  )}
                </span>
                <CollapsibleTrigger
                  type="button"
                  aria-label={"Toggle " + label}
                  className={cn(
                    "flex h-11 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-sm text-left font-medium outline-none focus-visible:ring-2",
                    checked && "text-muted-foreground",
                  )}
                >
                  <span className="min-w-0 flex-1 truncate" title={label}>
                    {label}
                  </span>
                  <ChevronRight
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground motion-safe:transition-transform",
                      open && "rotate-90",
                    )}
                  />
                </CollapsibleTrigger>
                <Hint label={label} content={hint} />
              </FrameHeader>
              <CollapsibleContent className="min-w-0">
                <FramePanel className="min-w-0 space-y-2 rounded-xl p-3">
                  {example ? (
                    <Example text={example} />
                  ) : (
                    <>
                      <p className="text-muted-foreground">{hint}</p>
                      <Guide agent={agent} dark={dark} label="Open API Keys" />
                    </>
                  )}
                </FramePanel>
              </CollapsibleContent>
            </Frame>
          </Collapsible>
        );
      })}
    </div>
  );
}

function SetupGuide(props: ChecklistProps) {
  const { agent, dark, state } = props;
  const complete = state.checked.every(Boolean);
  const examples = [
    "Recall project notes before prompts",
    "Save decisions for future sessions",
    "Carry workspace preferences across projects",
  ];
  return (
    <TooltipProvider>
      <div className={cn("grid min-w-0 grid-cols-1", dark ? "gap-4" : "gap-5")}>
        <AgentDetails agent={agent} dark={dark} complete={complete} />
        <Checklist {...props} />
        {complete && (
          <p role="status" className="flex items-start gap-2 text-xs">
            <CircleCheck className="size-4 shrink-0 text-success" />
            {agent.name} checklist reviewed. No plugin was installed.
          </p>
        )}
        {dark ? (
          <ul className="grid min-w-0 gap-2 text-xs leading-5 text-muted-foreground sm:grid-cols-3">
            {examples.map((text) => (
              <li key={text} className="flex items-start gap-2 rounded-lg border px-3 py-2">
                <Check className="mt-0.5 size-3.5 shrink-0 text-success" />
                {text}
              </li>
            ))}
          </ul>
        ) : (
          <div className="space-y-2 text-xs text-muted-foreground">
            <p className="font-medium">What you get</p>
            <ul className="list-disc space-y-2 pl-4">
              {examples.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}

export function AgentPanel({ flow }: { flow: OnboardingFlow }) {
  const [records, setRecords] = useState<Checklists>({});
  const dark = flow.variant === 8;
  const agent = previewFor(flow.values.agent);
  const setup = flow.id === "api";
  const custom = flow.id === "agent" || setup;
  if (flow.done) {
    return (
      <OnboardingSuccess
        flow={{
          ...flow,
          reset: () => {
            setRecords({});
            flow.reset();
          },
        }}
      />
    );
  }
  return (
    <OnboardingPanel
      flow={flow}
      hideHeading={custom}
      className="gap-8 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight sm:gap-10"
    >
      {custom ? (
        <>
          <header className="space-y-2">
            <h2>{setup ? "Set Up " + agent.name : "Choose Your Agent"}</h2>
            <p className="text-muted-foreground">
              {setup
                ? "Local preview only. No real key or installation required."
                : "Select the agent you’d like to set up first."}
            </p>
          </header>
          {setup ? (
            <SetupGuide
              key={agent.id}
              agent={agent}
              dark={dark}
              state={records[agent.id] ?? sampleChecklist()}
              change={(patch) => setRecords((current) => updateChecklist(current, agent.id, patch))}
            />
          ) : (
            <AgentPicker flow={flow} />
          )}
        </>
      ) : undefined}
    </OnboardingPanel>
  );
}
