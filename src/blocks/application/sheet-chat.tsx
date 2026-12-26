/** Free ReUI c-message-4/7 and c-message-scroller-2/3 composition, as in
 * ai-chat-transcript. MIT (c) 2025 Keenthemes Inc. Preserve REUI-LICENSE.txt.
 * The shared session owns reduced-motion streaming and cancellation. The
 * sheet adds conversation-specific context, notes and handoff actions.
 */
import { useMemo, useState } from "react";
import {
  Bot,
  Brain,
  Check,
  ChevronDown,
  ClipboardCheck,
  Ellipsis,
  FileText,
  History,
  ListChecks,
  RefreshCw,
  RotateCcw,
  SquarePen,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Message, MessageContent, MessageHeader, MessageFooter } from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import type { BlockMeta } from "@/data/types";
import { ComparisonCopy, ComparisonTip } from "../data/ai-chat-comparison-actions";
import { useChatDraft } from "../data/ai-chat-draft";
import { CHAT_MODELS, useChatSession, type ChatTurn } from "../data/ai-chat-session";
import SheetChatComposer from "./sheet-chat-composer";
import {
  askSheet,
  contextNames,
  retrySheet,
  snapshot,
  suggestions,
  visibleText,
  welcomeChat,
  type SheetChatKind,
} from "./sheet-chat-model";

function Answer({
  turn,
  kind,
  busy,
  noted,
  onNote,
  onVote,
  onRetry,
}: {
  turn: ChatTurn;
  kind: SheetChatKind;
  busy: boolean;
  noted: boolean;
  onNote: () => void;
  onVote: (vote: "up" | "down") => void;
  onRetry: () => void;
}) {
  const assistant = kind === "assistant";
  const pending = turn.status === "pending" || turn.status === "streaming";
  const body = visibleText(turn);
  const retryLabel = turn.status === "stopped" ? "Try again" : "Regenerate";
  return (
    <Message>
      {!assistant && <Bot aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
      <MessageContent className="gap-2">
        {assistant ? (
          <Collapsible>
            <CollapsibleTrigger asChild>
              <Button
                variant="ghost"
                size="xs"
                className="group -ms-1 text-xs font-normal text-muted-foreground"
              >
                <Brain />
                Context used · {turn.meta.model}
                <ChevronDown className="group-aria-expanded:rotate-180" />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-1 rounded-lg bg-muted p-2 text-xs leading-5 wrap-anywhere text-muted-foreground">
              Workspace snapshot {snapshot(turn.meta)}
              {turn.meta.webSearch && " · Sample web context"}
              {contextNames(turn.meta).map((name) => (
                <div key={name}>{name}</div>
              ))}
            </CollapsibleContent>
          </Collapsible>
        ) : (
          <MessageHeader className="gap-2 px-0">
            <span className="text-foreground">Ask Bricklane</span>
            <span className="font-normal">
              {turn.id.startsWith("intro-") && !turn.version ? "4 hours ago" : "Just now"}
            </span>
          </MessageHeader>
        )}
        <Bubble variant="ghost" aria-busy={pending}>
          <BubbleContent className="leading-5 whitespace-pre-wrap wrap-anywhere">
            {body}
            {pending && (
              <span className="ms-1 inline-flex align-middle text-muted-foreground">
                <Spinner className="size-3.5" />
              </span>
            )}
          </BubbleContent>
        </Bubble>
        <span
          role="status"
          className={turn.status === "stopped" ? "text-xs text-muted-foreground" : "sr-only"}
        >
          {pending
            ? "Generating reply"
            : turn.status === "stopped"
              ? "Reply stopped"
              : "Reply ready"}
        </span>
        {!pending && (
          <MessageFooter className="flex-wrap gap-1 px-0">
            {body && <ComparisonCopy text={body} />}
            {assistant && turn.status === "complete" && (
              <>
                <ComparisonTip label="Good response">
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label="Good response"
                    aria-pressed={turn.vote === "up"}
                    className="aria-pressed:bg-muted aria-pressed:text-foreground"
                    onClick={() => onVote("up")}
                  >
                    <ThumbsUp />
                  </Button>
                </ComparisonTip>
                <ComparisonTip label="Needs improvement">
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label="Needs improvement"
                    aria-pressed={turn.vote === "down"}
                    className="aria-pressed:bg-muted aria-pressed:text-foreground"
                    onClick={() => onVote("down")}
                  >
                    <ThumbsDown />
                  </Button>
                </ComparisonTip>
              </>
            )}
            <ComparisonTip label={retryLabel}>
              <Button
                size={turn.status === "stopped" ? "xs" : "icon-xs"}
                variant="ghost"
                disabled={busy}
                aria-label={retryLabel}
                onClick={onRetry}
              >
                <RotateCcw />
                {turn.status === "stopped" && "Try again"}
              </Button>
            </ComparisonTip>
            {assistant && turn.status === "complete" && (
              <ComparisonTip label={noted ? "View note" : "Create note"}>
                <Button
                  size="icon-xs"
                  variant="ghost"
                  aria-label={noted ? "View note" : "Create note"}
                  onClick={onNote}
                >
                  {noted ? <Check /> : <FileText />}
                </Button>
              </ComparisonTip>
            )}
          </MessageFooter>
        )}
      </MessageContent>
    </Message>
  );
}

function ChatPanel({ kind }: { kind: SheetChatKind }) {
  const assistant = kind === "assistant";
  const draft = useChatDraft();
  const session = useChatSession("welcome");
  const intro = useMemo(() => welcomeChat(kind), [kind]);
  // The generic hook contains other sample histories. Install this sheet's
  // history lazily at the first action, before the session applies its update.
  const welcome = session.state.activeId === "welcome";
  const state = welcome ? intro : session.state;
  const thread = state.threads.find((item) => item.id === state.activeId);
  const previous = state.threads.filter((item) => item.id !== state.activeId);
  const busy = Boolean(session.pending);
  const [revision, setRevision] = useState(1);
  const [notice, setNotice] = useState("");
  const [notes, setNotes] = useState<string[]>([]);
  const [showNotes, setShowNotes] = useState(false);
  const actionName = assistant ? "assistant" : "Ask Bricklane";

  function installWelcome() {
    if (welcome) session.setState(intro);
  }

  function select(id: string) {
    installWelcome();
    session.selectThread(id);
    draft.prepare("");
    draft.setWebSearch(false);
    setNotice(id === "new" ? "New chat started." : "");
  }

  function ask(text: string, fromComposer = false) {
    if (busy || !text.trim()) return;
    installWelcome();
    const meta = fromComposer ? draft.meta : { ...draft.meta, contextIds: [] };
    session.setState((current) => askSheet(current, kind, text, meta, revision));
    if (fromComposer) draft.prepare("");
    setNotice("");
  }

  return (
    <>
      <div className="flex min-w-0 shrink-0 items-center justify-between gap-1 px-3 pt-2">
        {assistant ? (
          <Select value={draft.model} onValueChange={draft.setModel}>
            <SelectTrigger
              size="sm"
              aria-label="Select assistant model"
              className="min-w-0 border-transparent bg-transparent shadow-none dark:bg-transparent"
            >
              <SelectValue>Bricklane AI · {draft.model}</SelectValue>
            </SelectTrigger>
            <SelectContent align="start" position="popper" className="reui-reference">
              {CHAT_MODELS.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span className="ps-1 text-sm font-medium">Ask Bricklane</span>
        )}
        <div className="flex shrink-0 items-center">
          <ComparisonTip label="New chat">
            <Button
              aria-label={assistant ? "Start new assistant thread" : "Start new Ask Bricklane chat"}
              size="icon-sm"
              variant="ghost"
              onClick={() => select("new")}
            >
              <SquarePen />
            </Button>
          </ComparisonTip>
          <ComparisonTip label="Refresh context">
            <Button
              size="icon-sm"
              variant="ghost"
              aria-label={`Refresh ${actionName} context`}
              onClick={() => {
                setRevision((value) => value + 1);
                setNotice(`Context refreshed · workspace snapshot ${revision + 1}`);
              }}
            >
              <RefreshCw />
            </Button>
          </ComparisonTip>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon-sm" variant="ghost" aria-label={`Open ${actionName} actions`}>
                <Ellipsis />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="reui-reference max-w-[calc(100vw-2rem)]">
              <DropdownMenuItem
                disabled={busy || !thread?.turns.length}
                onSelect={() => ask("Summarize thread")}
              >
                <ListChecks />
                Summarize thread
              </DropdownMenuItem>
              <DropdownMenuItem disabled={busy} onSelect={() => ask("Draft QA checklist")}>
                <ClipboardCheck />
                Draft QA checklist
              </DropdownMenuItem>
              {assistant && (
                <DropdownMenuItem onSelect={() => setShowNotes(true)}>
                  <FileText />
                  Notes ({notes.length})
                </DropdownMenuItem>
              )}
              {previous.length > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Recent chats</DropdownMenuLabel>
                  {previous.map((item) => (
                    <DropdownMenuItem key={item.id} onSelect={() => select(item.id)}>
                      <History />
                      <span className="max-w-56 truncate">{item.title}</span>
                    </DropdownMenuItem>
                  ))}
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      {notice && (
        <p role="status" className="px-4 pt-1 text-xs text-muted-foreground">
          {notice}
        </p>
      )}
      <div className="min-h-0 min-w-0 flex-1">
        <MessageScrollerProvider
          key={state.activeId}
          autoScroll
          defaultScrollPosition="start"
          scrollPreviousItemPeek={36}
          scrollMargin={12}
        >
          <MessageScroller>
            <MessageScrollerViewport aria-label="Chat transcript">
              <MessageScrollerContent aria-busy={busy} className="min-w-0 gap-4 px-4 py-5">
                <div className="mb-1 min-w-0 space-y-3">
                  <h3 className="text-lg leading-6 font-medium">
                    {assistant
                      ? "What can Bricklane do for you?"
                      : "What can Ask Bricklane help with?"}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {suggestions[kind].map((prompt) => (
                      <Button
                        key={prompt}
                        variant="outline"
                        size="sm"
                        className="h-auto min-h-8 max-w-full text-left whitespace-normal"
                        disabled={busy}
                        onClick={() => ask(prompt)}
                      >
                        {prompt}
                      </Button>
                    ))}
                  </div>
                </div>
                {thread?.turns.map((turn) => (
                  <MessageScrollerItem
                    key={turn.id}
                    messageId={turn.id}
                    scrollAnchor={turn.role === "user" && !turn.id.startsWith("intro-")}
                  >
                    {turn.role === "user" ? (
                      <Message align="end">
                        <MessageContent>
                          <Bubble align="end" className="max-w-[86%]">
                            <BubbleContent className="rounded-xl px-3 py-1.5 leading-5 whitespace-pre-wrap wrap-anywhere">
                              {turn.body}
                            </BubbleContent>
                          </Bubble>
                        </MessageContent>
                      </Message>
                    ) : (
                      <Answer
                        turn={turn}
                        kind={kind}
                        busy={busy}
                        noted={notes.includes(turn.body)}
                        onNote={() => {
                          setNotes((current) =>
                            current.includes(turn.body) ? current : [turn.body, ...current],
                          );
                          setShowNotes(true);
                        }}
                        onVote={(vote) => {
                          installWelcome();
                          session.vote(turn.id, vote);
                        }}
                        onRetry={() => {
                          installWelcome();
                          session.setState((current) => retrySheet(current, kind, turn.id));
                        }}
                      />
                    )}
                  </MessageScrollerItem>
                ))}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton variant="outline" className="rounded-full shadow-sm" />
          </MessageScroller>
        </MessageScrollerProvider>
      </div>
      <SheetChatComposer
        kind={kind}
        draft={draft}
        busy={busy}
        onSend={() => ask(draft.value, true)}
        onStop={session.stop}
      />
      {assistant && (
        <Dialog open={showNotes} onOpenChange={setShowNotes}>
          <DialogContent className="reui-reference max-h-[80dvh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Assistant notes</DialogTitle>
              <DialogDescription>Saved in this preview while the panel is open.</DialogDescription>
            </DialogHeader>
            {notes.length === 0 && <p className="text-sm text-muted-foreground">No saved notes.</p>}
            {notes.map((text, i) => (
              <div key={text} className="rounded-lg border p-3">
                <p className="text-sm whitespace-pre-wrap wrap-anywhere">{text}</p>
                <div className="mt-2 flex justify-end gap-1">
                  <ComparisonCopy label={`Copy note ${i + 1}`} text={text} />
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label={`Remove note ${i + 1}`}
                    onClick={() => setNotes((current) => current.filter((note) => note !== text))}
                  >
                    <X />
                  </Button>
                </div>
              </div>
            ))}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

export default function SheetChat({
  block,
}: {
  block: BlockMeta;
  onClose: () => void;
  surface?: HTMLDivElement | null;
}) {
  return <ChatPanel key={block.id} kind={block.id === "sheet-4" ? "assistant" : "copilot"} />;
}
