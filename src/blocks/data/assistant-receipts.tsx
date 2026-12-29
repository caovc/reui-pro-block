import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { CodeBlock, CodeBlockCopyButton } from "@/components/reui/code-block/code-block";
import { Frame, FrameHeader, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAssistant, type AssistantController } from "./assistant-controller";
import { UndoThread } from "./assistant-history";
import { AssistantMessages, ReplyActions, type AssistantReply } from "./assistant-messages";
import { Composer, ModelPicker, ScopeChips } from "./assistant-composer";
import { AttachReference, RunMenu, type ReceiptSettings } from "./assistant-run-menu";
import { demoPatch, receiptProfile, trace } from "./assistant-workspace-model";

const stats = [
  ["Queued", "41", "text-foreground"],
  ["Retries left", "6 of 50", "text-destructive"],
  ["Oldest event", "2h 14m", "text-amber-600 dark:text-amber-400"],
] as const;

function TraceList({ stalled }: { stalled: boolean }) {
  return (
    <ul aria-label="Run trace" className="space-y-2 px-3 py-3 text-xs">
      {trace.map(([command, result], index) => {
        const failed = stalled && index === trace.length - 1;
        return (
          <li key={command} className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
            <span
              className={cn(
                "size-1.5 self-center rounded-full",
                failed ? "bg-destructive" : "bg-emerald-500",
              )}
            />
            <code>{command}</code>
            <span className="sr-only">{failed ? "Failed" : "Completed"}</span>
            <span className="min-w-0 text-muted-foreground">
              {!stalled && index === 2 ? "Local preview complete" : result}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Receipt({
  chat,
  settings,
  item,
}: {
  chat: AssistantController;
  settings: ReceiptSettings;
  item: AssistantReply;
}) {
  const { turn, text, complete, plan } = item;
  const metrics = plan.view === "metrics",
    patch = plan.view === "patch",
    detailed = settings.details;
  const compact = settings.density === "compact";
  const copy = [
    text,
    complete && patch ? demoPatch : "",
    complete && metrics ? stats.map(([name, value]) => name + " · " + value).join("\n") : "",
  ]
    .filter(Boolean)
    .join("\n\n");
  return (
    <article className="group/receipt min-w-0">
      <Frame className="gap-0 overflow-hidden rounded-xl border bg-muted/90 p-0 shadow-xs">
        <FrameHeader
          className={cn(
            "flex-row flex-wrap items-center justify-between gap-1 bg-background/90 px-3",
            compact ? "py-1" : "py-2",
          )}
        >
          <div className="flex min-w-0 items-center gap-2">
            <strong className="font-semibold">Beacon</strong>
            {detailed && (
              <span className="truncate text-xs text-muted-foreground">· {turn.meta.model}</span>
            )}
          </div>
          {detailed && (
            <span
              className="text-xs text-muted-foreground tabular-nums"
              aria-label="Simulated run details"
            >
              {complete
                ? metrics
                  ? "2.6s · 1,315 tokens"
                  : patch
                    ? "1.4s · 640 tokens"
                    : "4.2s · 2,140 tokens"
                : turn.status === "stopped"
                  ? "Stopped"
                  : "Reading…"}
            </span>
          )}
        </FrameHeader>
        <FramePanel
          className={cn(
            "min-w-0 rounded-none border-x-0 bg-background px-3 shadow-none",
            compact ? "py-2" : "py-3",
          )}
        >
          <p
            className={cn(
              "whitespace-pre-wrap wrap-anywhere",
              compact ? "leading-5" : "leading-relaxed",
            )}
          >
            {text}
          </p>
          {complete && patch && (
            <CodeBlock code={demoPatch} language="typescript" wrap className="mt-3 max-w-full">
              <CodeBlockCopyButton />
            </CodeBlock>
          )}
        </FramePanel>
        {complete && metrics && (
          <dl className={cn("grid grid-cols-3 gap-1.5 px-3", compact ? "py-2" : "py-3")}>
            {stats.map(([name, value, tone]) => (
              <div key={name}>
                <dt className="text-xs text-muted-foreground">{name}</dt>
                <dd className={cn("font-semibold tabular-nums sm:text-base", tone)}>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {detailed && complete && plan.view === "trace" && (
          <TraceList stalled={plan.read?.includes("billing") ?? false} />
        )}
      </Frame>
      {complete && (
        <ReplyActions
          chat={chat}
          turn={turn}
          variant="reply"
          copyText={copy}
          className="mt-1.5 transition-opacity group-focus-within/receipt:opacity-100 group-hover/receipt:opacity-100 motion-reduce:transition-none [@media(hover:hover)]:opacity-0"
        />
      )}
    </article>
  );
}

const starters = ["Why did the refund fail?", "How bad is the backlog?", "Show the patch"];

function Prompts({ chat }: { chat: AssistantController }) {
  const { session } = chat;
  const turns = session.thread?.turns ?? [];
  const last = turns.at(-1);
  const options =
    last?.status === "complete"
      ? receiptProfile.respond(turns.at(-2)?.body ?? "", last.meta, last.version).followups
      : last
        ? []
        : starters;
  if (!options?.length) return null;
  return (
    <div role="group" aria-label="Suggested questions" className="flex flex-wrap gap-2">
      {options.map((prompt) => (
        <Button
          key={prompt}
          size="sm"
          variant="outline"
          className="h-8 rounded-full border-border bg-background px-3 text-xs font-normal shadow-none"
          onClick={() => chat.send(prompt)}
        >
          {prompt}
          <ArrowRight data-icon="inline-end" className="size-3 text-muted-foreground" />
        </Button>
      ))}
    </div>
  );
}

export default function RunReceipts() {
  const chat = useAssistant(receiptProfile);
  const [settings, setSettings] = useState<ReceiptSettings>({
    details: true,
    timestamps: true,
    density: "comfortable",
  });
  return (
    <section
      aria-label="Beacon chat"
      className="reui-reference relative isolate flex h-dvh min-h-0 flex-col overflow-hidden bg-background text-sm"
    >
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-35 [mask-image:radial-gradient(ellipse_at_center,black,transparent_80%)]"
        style={{
          backgroundImage:
            "radial-gradient(circle, var(--muted-foreground) 0.6px, transparent 0.8px)",
          backgroundSize: "5px 5px",
        }}
      />
      <RunMenu
        chat={chat}
        settings={settings}
        change={(next) => setSettings((current) => ({ ...current, ...next }))}
      />
      <UndoThread chat={chat} />
      <AssistantMessages
        chat={chat}
        times={settings.timestamps}
        className={cn("max-w-[47rem] pb-2", settings.density === "compact" ? "gap-2" : "gap-5")}
        empty={
          <div className="mx-auto my-8 max-w-xs space-y-1 text-center">
            <h2 className="text-xl font-semibold">Start a run</h2>
            <p className="text-muted-foreground">
              Ask about the sample refunds, retry budget or delivery code.
            </p>
          </div>
        }
        answer={(item) => <Receipt item={item} chat={chat} settings={settings} />}
      >
        <Prompts chat={chat} />
      </AssistantMessages>
      <div className="mx-auto w-full max-w-[47rem] shrink-0 px-4 pb-3 pt-4">
        <div className="rounded-xl border bg-background/95 shadow-xs">
          <ScopeChips chat={chat} run />
          <div className="-mx-px -mb-px">
            <Composer
              chat={chat}
              variant="receipt"
              label="Message Beacon"
              placeholder="Ask anything about this incident"
              controls={
                <>
                  <AttachReference chat={chat} />
                  <ModelPicker chat={chat} run />
                </>
              }
            />
          </div>
        </div>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Local demo. Review the trace before using a suggestion.
        </p>
      </div>
    </section>
  );
}
