/** Free ReUI c-dropdown-menu-6/7, c-popover-10, c-tooltip-3 and Kbd.
 * MIT, Keenthemes. See ../../components/reui/REUI-LICENSE.txt.
 */
import { useState } from "react";
import {
  Calendar,
  ChevronDown,
  Copy,
  KeyRound,
  PanelRight,
  Paperclip,
  SlidersHorizontal,
  Sparkles,
  SquarePen,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ComparisonTip } from "./ai-chat-comparison-actions";
import { meetingTime } from "./voice-calendar";
import type { VoiceController } from "./voice-controller";
import { models, voiceTranscript } from "./voice-model";

const recent: Record<string, [string, string]> = {
  reshuffle: ["Two meetings overlap lunch", "Now"],
  review: ["Two decisions and an open question", "Tue"],
  hiring: ["Check availability for interviews", "Mon"],
};

function ThreadPicker({ chat }: { chat: VoiceController }) {
  const [open, setOpen] = useState(false);
  const title = chat.session.thread?.title ?? "New conversation";
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className="min-w-0 shrink gap-2 px-1.5 text-sm"
          aria-label={"Recent chats, " + title}
        >
          <Sparkles aria-hidden="true" />
          <span className="truncate">{title}</span>
          <ChevronDown className="size-3.5 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label="Recent chats"
        className="max-h-[min(75dvh,24rem)] w-[min(20rem,calc(100vw-1.5rem))] overflow-y-auto p-1"
      >
        <div role="group" aria-label="Recent">
          <p className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Recent</p>
          {chat.state.threads.map((thread) => {
            const [summary, time] = recent[thread.id] ?? [thread.turns.at(-1)?.body, "Now"];
            return (
              <Button
                key={thread.id}
                variant={chat.state.activeId === thread.id ? "secondary" : "ghost"}
                className="h-auto w-full justify-between gap-2 px-2 py-2 text-start"
                onClick={() => {
                  setOpen(false);
                  chat.selectThread(thread.id);
                }}
              >
                <span className="grid min-w-0 gap-0.5">
                  <span className="truncate">{thread.title}</span>
                  <span className="truncate text-xs font-normal text-muted-foreground">
                    {thread.turns.length ? summary : "No messages"}
                  </span>
                </span>
                <span className="shrink-0 text-xs font-normal text-muted-foreground">{time}</span>
              </Button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ChatSettings({ chat }: { chat: VoiceController }) {
  const thread = chat.session.thread;
  async function copy() {
    if (!thread) return;
    try {
      await navigator.clipboard.writeText(voiceTranscript(thread, chat.showSources));
      toast.success("Transcript copied");
    } catch {
      toast.error("Clipboard unavailable. Select the messages to copy them.");
    }
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Chat settings" title="Chat settings">
          <SlidersHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        aria-label="Chat settings"
        className="w-[min(17rem,calc(100vw-1.5rem))]"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>Answers</DropdownMenuLabel>
          <DropdownMenuCheckboxItem
            checked={chat.showSources}
            onCheckedChange={(checked) => chat.setShowSources(checked === true)}
          >
            <span>
              Show sources
              <span className="block text-xs text-muted-foreground">
                Cite documents behind an answer
              </span>
            </span>
          </DropdownMenuCheckboxItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Chat</DropdownMenuLabel>
          <DropdownMenuItem disabled={!thread?.turns.length} onSelect={copy}>
            <Copy />
            Copy transcript
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            disabled={!thread?.turns.length}
            onSelect={chat.clear}
          >
            <Trash2 />
            Clear chat
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function VoiceHeader({
  chat,
  wide,
  widen,
  hide,
}: {
  chat: VoiceController;
  wide: boolean;
  widen: () => void;
  hide: () => void;
}) {
  return (
    <div className="-m-2 flex h-[49px] min-w-0 items-center justify-between gap-1 border-b px-2 md:pe-3">
      <ThreadPicker chat={chat} />
      <div className="flex shrink-0 items-center gap-0.5 text-muted-foreground">
        <ComparisonTip label={wide ? "Narrow the panel" : "Widen the panel"}>
          <Button
            variant="ghost"
            size="icon-sm"
            className="hidden md:inline-flex"
            aria-label="Widen the panel"
            aria-pressed={wide}
            onClick={widen}
          >
            <PanelRight />
          </Button>
        </ComparisonTip>
        <ComparisonTip label="New chat">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="New chat"
            onClick={() => chat.selectThread("new")}
          >
            <SquarePen />
          </Button>
        </ComparisonTip>
        <ChatSettings chat={chat} />
        <ComparisonTip label="Hide assistant">
          <Button variant="ghost" size="icon-sm" aria-label="Hide assistant" onClick={hide}>
            <X />
          </Button>
        </ComparisonTip>
      </div>
    </div>
  );
}

function ModelMenu({ chat }: { chat: VoiceController }) {
  const { draft, mode, setMode } = chat;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          size="xs"
          variant="ghost"
          className="min-w-0 gap-1.5 font-normal"
          aria-label={"Model " + draft.model + ", mode " + mode}
        >
          <span className="truncate">{draft.model}</span>
          <span
            aria-hidden="true"
            className="size-1 shrink-0 rounded-full bg-muted-foreground/40"
          />
          {mode}
          <ChevronDown aria-hidden="true" className="size-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Model</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={draft.model} onValueChange={draft.setModel}>
            {models.map((model) => (
              <DropdownMenuRadioItem key={model.name} value={model.name}>
                <span>
                  {model.name}
                  <span className="block text-xs text-muted-foreground">{model.description}</span>
                </span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Mode</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={mode}
            onValueChange={(value) => setMode(value === "Act" ? "Act" : "Ask")}
          >
            <DropdownMenuRadioItem value="Ask">
              <span>
                Ask<span className="block text-xs text-muted-foreground">Answers, never edits</span>
              </span>
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="Act">
              <span>
                Act
                <span className="block text-xs text-muted-foreground">
                  Proposes edits you approve
                </span>
              </span>
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Shortcuts() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size="xs" variant="ghost" aria-label="Keyboard shortcuts" className="font-normal">
          <KeyRound />
          <span className="hidden md:inline">Shortcuts</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent side="top" align="end" className="w-56" aria-label="Keyboard shortcuts">
        {[
          ["Send", "Enter"],
          ["New line", "Shift", "Enter"],
          ["Cancel recording", "Esc"],
        ].map(([label, ...keys]) => (
          <div key={label} className="flex items-center justify-between gap-3">
            {label}
            <KbdGroup>
              {keys.map((key) => (
                <Kbd key={key}>{key}</Kbd>
              ))}
            </KbdGroup>
          </div>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function MeetingPicker({ chat }: { chat: VoiceController }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="xs"
          className="font-normal"
          aria-label="Attach a meeting"
          disabled={chat.capturing}
        >
          <Paperclip />
          <span className="hidden md:inline">Attach</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="end"
        className="w-[min(18rem,calc(100vw-1.5rem))]"
        aria-label="Attach a meeting"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>Attach a meeting</DropdownMenuLabel>
          {chat.state.schedule.map((meeting) => (
            <DropdownMenuItem
              key={meeting.id}
              disabled={chat.draft.contextIds.includes(meeting.id)}
              onSelect={() => chat.toggleMeeting(meeting.id)}
            >
              <Calendar aria-hidden="true" />
              <span className="min-w-0 flex-1">{meeting.title}</span>
              <span className="text-xs text-muted-foreground">{meetingTime(meeting)}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ComposerTools({ chat }: { chat: VoiceController }) {
  return (
    <div className="flex w-full min-w-0 items-center justify-between gap-1 px-1 text-muted-foreground">
      <ModelMenu chat={chat} />
      <div className="flex shrink-0 gap-1">
        <Shortcuts />
        <MeetingPicker chat={chat} />
      </div>
    </div>
  );
}
