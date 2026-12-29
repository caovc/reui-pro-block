// Free ReUI Input Group, file chips, menu and keyboard actions.
import type { ReactNode } from "react";
import {
  ArrowUp,
  BookOpen,
  ChartColumn,
  Check,
  ChevronDown,
  Code2,
  Database,
  FileText,
  Paperclip,
  Send,
  Sparkles,
  Square,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupTextarea } from "@/components/ui/input-group";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";
import { responseModels } from "./assistant-workspace-model";
import type { SourceChoice } from "./assistant-model";
import type { AssistantController } from "./assistant-controller";

export function SourceMark({ source }: { source: SourceChoice }) {
  const Icon =
    source.kind === "data"
      ? Database
      : source.kind === "code"
        ? Code2
        : source.kind === "book"
          ? BookOpen
          : source.kind === "sheet"
            ? ChartColumn
            : FileText;
  return <Icon aria-hidden="true" className="size-3.5 shrink-0" />;
}

export function ScopeChips({ chat, run = false }: { chat: AssistantController; run?: boolean }) {
  return (
    <div
      role="group"
      aria-label={run ? "Sources this run can read" : "Sources this chat can read"}
      className="flex min-w-0 flex-wrap gap-2 px-3 py-2"
    >
      {chat.profile.sources.map((item) => {
        const enabled = chat.draft.contextIds.includes(item.id);
        return (
          <Button
            key={item.id}
            type="button"
            variant="outline"
            size="xs"
            aria-pressed={enabled}
            title={(enabled ? "Exclude " : "Include ") + item.label}
            onClick={() => chat.toggle(item.id)}
            className="h-7 max-w-full min-w-0 gap-1 bg-background font-normal aria-[pressed=false]:bg-muted/60 aria-[pressed=false]:text-muted-foreground aria-[pressed=false]:line-through"
          >
            <SourceMark source={item} />
            <span className="truncate">{item.label}</span>
          </Button>
        );
      })}
    </div>
  );
}

export function ModelPicker({ chat, run = false }: { chat: AssistantController; run?: boolean }) {
  const { draft } = chat;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          aria-label={"Model, " + draft.model}
          variant={run ? "ghost" : "outline"}
          type="button"
          size="sm"
          className="ms-auto min-w-0 gap-1.5 rounded-full text-xs sm:text-sm"
        >
          <Sparkles />
          <span className="truncate">{draft.model}</span>
          <ChevronDown className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Model</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={draft.model} onValueChange={draft.setModel}>
            {responseModels.slice(0, run ? 3 : 4).map(([name, detail]) => (
              <DropdownMenuRadioItem value={name} key={name}>
                {name}
                {run && <span className="ms-auto text-xs text-muted-foreground">{detail}</span>}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function MentionSource({ chat }: { chat: AssistantController }) {
  const { draft, profile } = chat;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" type="button" size="icon-sm" aria-label="Mention a file">
          <Paperclip />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        aria-label="Mention a file"
        onCloseAutoFocus={(event) => {
          if (draft.value.startsWith("@")) event.preventDefault();
        }}
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel>Mention a file</DropdownMenuLabel>
          {profile.sources.map((item) => (
            <DropdownMenuItem
              key={item.id}
              onSelect={() => {
                const mention = "@" + item.label;
                const ids = draft.contextIds.includes(item.id)
                  ? draft.contextIds
                  : [...draft.contextIds, item.id];
                draft.prepare(
                  draft.value.includes(mention) ? draft.value : mention + " " + draft.value,
                  ids,
                );
              }}
            >
              <SourceMark source={item} />
              {item.label}
              {draft.contextIds.includes(item.id) && <Check className="ms-auto" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Composer({
  chat,
  label,
  placeholder,
  limit,
  controls,
  footer,
  sendLabel = "Send message",
  variant = "message",
  onSend,
}: {
  chat: AssistantController;
  label: string;
  placeholder: string;
  limit?: number;
  controls?: ReactNode;
  footer?: ReactNode;
  sendLabel?: string;
  variant?: "message" | "report" | "receipt";
  onSend?: () => void;
}) {
  const { draft, session } = chat;
  const isMessage = variant === "message";
  const disabled = !draft.value.trim() || !!(limit && draft.value.length > limit);
  const SendIcon = variant === "report" ? Send : ArrowUp;
  function submit() {
    if (!disabled && chat.send()) onSend?.();
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="min-w-0"
    >
      <InputGroup className="min-w-0 rounded-xl bg-background shadow-none">
        <InputGroupTextarea
          aria-label={label}
          ref={draft.bindTextarea}
          value={draft.value}
          maxLength={limit}
          placeholder={placeholder}
          rows={2}
          onChange={(event) => draft.setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (!session.pending) submit();
            }
          }}
          className={cn(
            "max-h-36 min-h-12 resize-none text-base wrap-anywhere md:text-sm",
            !isMessage && "min-h-17",
          )}
        />
        <InputGroupAddon align="block-end" className="min-w-0 flex-nowrap gap-1.5 px-2.5 py-2">
          {controls}
          {limit && (
            <span className="text-xs font-normal tabular-nums">
              {draft.value.length} / {limit}
            </span>
          )}
          <div className="ms-auto flex shrink-0 items-center gap-1.5">
            {variant === "receipt" && <Kbd className="max-sm:hidden">Enter</Kbd>}
            {session.pending ? (
              <Button
                variant="default"
                size="icon-sm"
                type="button"
                className="rounded-full"
                aria-label="Stop reply"
                onClick={session.stop}
              >
                <Square className="fill-current" />
              </Button>
            ) : (
              <Button
                type="submit"
                size="icon-sm"
                disabled={disabled}
                className={cn("rounded-full", isMessage && "size-7")}
                aria-label={sendLabel}
              >
                <SendIcon />
              </Button>
            )}
          </div>
        </InputGroupAddon>
      </InputGroup>
      {footer}
    </form>
  );
}
