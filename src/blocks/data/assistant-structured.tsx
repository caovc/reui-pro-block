// Workspace prompts with ReUI Bubble, Message Scroller, Table, Code Block,
// and Input Group. Sources, tasks and responses exist only in this example.
import { useState } from "react";
import {
  Check,
  ChevronDown,
  Download,
  EllipsisVertical,
  Link2,
  ListPlus,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/brand-mark";
import { CodeBlock, CodeBlockCopyButton } from "@/components/reui/code-block/code-block";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuGroup,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableCell,
  TableRow,
} from "@/components/ui/table";
import { Toggle } from "@/components/ui/toggle";
import { downloadFile } from "@/lib/download";
import { cn } from "@/lib/utils";
import { ComparisonTip } from "./ai-chat-comparison-actions";
import { useAssistant, type AssistantController } from "./assistant-controller";
import { AssistantMessages, ReplyActions, type AssistantReply } from "./assistant-messages";
import { HistoryPicker, UndoThread } from "./assistant-history";
import { Composer, ModelPicker, MentionSource, ScopeChips } from "./assistant-composer";
import { transcript } from "./assistant-model";
import {
  accountNotes,
  demoPatch,
  rankedPlans,
  starterPrompts,
  structuredProfile,
} from "./assistant-workspace-model";
import "../reference.css";

function Report({ view }: { view?: string }) {
  if (view === "table")
    return (
      <div className="my-3 rounded-xl border">
        <Table aria-label="Q3 cancellations" className="text-xs tabular-nums sm:text-sm">
          <TableHeader>
            <TableRow>
              {["Plan", "Accounts", "Lost", "Rate"].map((name, i) => (
                <TableHead key={name} className={cn("px-1.5 sm:px-4", i && "text-right")}>
                  {name}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rankedPlans.map((row) => (
              <TableRow key={row.plan}>
                <TableCell className="px-1.5 font-medium sm:px-4">{row.plan}</TableCell>
                <TableCell className="px-1.5 text-right sm:px-4">
                  {row.accounts.toLocaleString("en-US")}
                </TableCell>
                <TableCell className="px-1.5 text-right sm:px-4">{row.lost}</TableCell>
                <TableCell className="px-1.5 text-right sm:px-4">
                  {((row.lost / row.accounts) * 100).toFixed(1)}%
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  if (view === "patch")
    return (
      <CodeBlock code={demoPatch} language="typescript" wrap className="my-3 max-w-full">
        <CodeBlockCopyButton />
      </CodeBlock>
    );
  if (view === "notes")
    return (
      <ol className="my-3 space-y-2 border-s-2 ps-4">
        {accountNotes.map(([label, count, detail]) => (
          <li key={label}>
            <span className="font-medium">
              {label} · {count}
            </span>
            <p className="text-muted-foreground">{detail}</p>
          </li>
        ))}
      </ol>
    );
  if (view === "release")
    return (
      <ul className="my-3 list-inside list-disc">
        <li>Complete coverage for keyboard navigation</li>
        <li>Check invoice translations</li>
      </ul>
    );
  return null;
}

function ReportAnswer({ item, chat }: { item: AssistantReply; chat: AssistantController }) {
  const { text, turn, plan, complete, last } = item;
  const [saved, setSaved] = useState(false);
  const read = structuredProfile.sources.filter((s) => plan.read?.includes(s.id));
  return (
    <div className="min-w-0 space-y-2 text-sm leading-relaxed wrap-anywhere">
      <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
        <BrandMark className="size-5" />
        Bricklane
        <span className="text-muted-foreground">{turn.meta.model}</span>
      </div>
      {read.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Read {read.map((source) => source.label).join(" · ")}
        </p>
      )}
      <p>{text || (turn.status === "pending" ? "Working…" : "")}</p>
      {complete && (
        <>
          <Report view={plan.view} />
          <ReplyActions chat={chat} turn={turn}>
            <Button variant="ghost" size="xs" aria-pressed={saved} onClick={() => setSaved(!saved)}>
              {saved ? <Check /> : <ListPlus />} {saved ? "Remove task" : "Add as task"}
            </Button>
          </ReplyActions>
          {saved && (
            <p role="status" className="text-xs">
              Saved to this preview’s tasks.
            </p>
          )}
          {last &&
            plan.followups?.map((question) => (
              <Button
                key={question}
                variant="outline"
                size="sm"
                className="me-2 mb-2 h-auto max-w-full py-1 text-start whitespace-normal"
                onClick={() => chat.send(question)}
              >
                {question}
              </Button>
            ))}
        </>
      )}
    </div>
  );
}

function ChatToolbar({
  chat,
  onHistoryChange,
}: {
  chat: AssistantController;
  onHistoryChange: (open: boolean) => void;
}) {
  const thread = chat.session.thread;
  const canShare = chat.profile.samples.some((sample) => sample.id === thread?.id);
  async function copyLink() {
    const url = new URL(window.location.href);
    const [path, search] = url.hash.split("?");
    const params = new URLSearchParams(search);
    if (canShare && thread) params.set("sample", thread.id);
    else params.delete("sample");
    url.hash = path + "?" + params.toString();
    try {
      await navigator.clipboard.writeText(url.href);
      toast.success(
        canShare ? "Sample link copied" : "Preview link copied. Local messages stay here.",
      );
    } catch {
      toast.error("Clipboard unavailable");
    }
  }
  return (
    <header className="flex min-h-14 shrink-0 items-center gap-1 border-b border-transparent px-3 sm:px-5">
      <HistoryPicker chat={chat} onVisibilityChange={onHistoryChange}>
        <Button
          variant="ghost"
          aria-label="Chat history"
          className="min-w-0 shrink gap-1.5 px-1 text-sm"
        >
          <span className="truncate">{thread?.title ?? "New chat"}</span>
          <ChevronDown className="text-muted-foreground" />
        </Button>
      </HistoryPicker>
      <div className="ms-auto flex items-center gap-1">
        <ComparisonTip label="New chat">
          <Button
            variant="ghost"
            aria-label="New chat"
            size="icon-sm"
            onClick={() => chat.select("new")}
          >
            <Plus />
          </Button>
        </ComparisonTip>
        <Toggle
          aria-label="Chat memory"
          pressed={chat.memory}
          onPressedChange={chat.setMemory}
          title="Keep selected sources and model between chats"
          className="h-8 px-2 text-xs max-sm:hidden"
        >
          Memory
        </Toggle>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Chat options">
              <EllipsisVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuGroup>
              <DropdownMenuLabel>This chat</DropdownMenuLabel>
              <DropdownMenuItem onSelect={copyLink}>
                <Link2 />
                Copy link
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!thread}
                onSelect={() => {
                  if (thread) downloadFile("workspace-chat.txt", transcript(thread));
                }}
              >
                <Download />
                Export transcript
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator className="sm:hidden" />
            <DropdownMenuItem className="sm:hidden" onSelect={() => chat.setMemory(!chat.memory)}>
              {chat.memory ? "Turn off chat memory" : "Turn on chat memory"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

export default function StructuredAnswers() {
  const [profile] = useState(() => ({
    ...structuredProfile,
    start: new URLSearchParams(window.location.hash.split("?")[1]).get("sample") ?? undefined,
  }));
  const chat = useAssistant(profile);
  const [historyOpen, setHistoryOpen] = useState(false);
  const active = !!chat.session.thread;
  return (
    <section
      aria-label="Structured Answers"
      className="reui-reference flex h-svh min-w-0 flex-col bg-background"
    >
      <ChatToolbar chat={chat} onHistoryChange={setHistoryOpen} />
      {!historyOpen && <UndoThread chat={chat} />}
      <div className={cn("flex min-h-0 min-w-0 flex-1 flex-col", !active && "overflow-y-auto")}>
        {active && (
          <AssistantMessages
            chat={chat}
            answer={(item) => <ReportAnswer item={item} chat={chat} />}
          />
        )}
        <div
          className={cn(
            "mx-auto w-full max-w-[50rem] shrink-0 px-3 py-5 sm:px-4",
            !active && "my-auto pb-12",
          )}
        >
          {!active && (
            <div className="mb-12 flex flex-col items-center gap-5 text-center sm:mb-14">
              <BrandMark className="size-10" />
              <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">
                Good morning, Maya.
              </h1>
            </div>
          )}
          <div className="min-w-0 rounded-xl border bg-muted/40 shadow-xs">
            <ScopeChips chat={chat} />
            <Composer
              chat={chat}
              label="Message Bricklane Chat"
              variant="report"
              placeholder="Ask about churn, the refund handler, or any selected file…"
              controls={
                <>
                  <MentionSource chat={chat} />
                  <ModelPicker chat={chat} />
                </>
              }
            />
          </div>
          {!active && (
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {starterPrompts.map(([before, bold, after]) => (
                <Button
                  key={bold}
                  variant="outline"
                  className="h-auto w-full min-w-0 items-start justify-start p-3 text-start text-sm leading-5 font-normal whitespace-normal text-muted-foreground shadow-none"
                  onClick={() => chat.send(before + bold + after)}
                >
                  <span>
                    {before}
                    <span className="font-medium text-foreground">{bold}</span>
                    {after}
                  </span>
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
