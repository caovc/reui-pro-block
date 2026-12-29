import { useRef } from "react";
import { ChevronDown, Plus, SlidersHorizontal, Star } from "lucide-react";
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
import { cn } from "@/lib/utils";
import type { AssistantController } from "./assistant-controller";

export type ReceiptSettings = {
  details: boolean;
  timestamps: boolean;
  density: "comfortable" | "compact";
};

export function RunMenu({
  chat,
  settings,
  change,
}: {
  chat: AssistantController;
  settings: ReceiptSettings;
  change: (next: Partial<ReceiptSettings>) => void;
}) {
  const { session, profile } = chat;
  const thread = session.thread;
  const groups = ["Today", "Earlier"].map((group) => ({
    group,
    threads: session.state.threads.filter((item) => item.group === group),
  }));
  return (
    <header className="flex min-w-0 items-center gap-1 bg-background p-2 sm:px-4 sm:py-3">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="me-auto min-w-0 gap-1.5 font-medium">
            <span className="truncate">{thread?.title || "New chat"}</span>
            <ChevronDown className="shrink-0 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          collisionPadding={12}
          className="reui-reference max-h-[70dvh] w-[min(22rem,calc(100vw-1.5rem))]"
        >
          <DropdownMenuItem onClick={() => chat.select("new")}>
            <Plus />
            New chat
          </DropdownMenuItem>
          {thread || session.state.threads.length ? <DropdownMenuSeparator /> : null}
          <DropdownMenuRadioGroup value={session.state.activeId} onValueChange={chat.select}>
            {groups.map(
              ({ group, threads }) =>
                threads.length > 0 && (
                  <DropdownMenuGroup key={group}>
                    <DropdownMenuLabel>{group}</DropdownMenuLabel>
                    {threads.map((item) => {
                      const sample = profile.samples.find((record) => record.id === item.id);
                      return (
                        <DropdownMenuRadioItem
                          key={item.id}
                          value={item.id}
                          className="flex min-w-0 gap-2"
                        >
                          {item.pinned && (
                            <Star className="size-3 shrink-0 fill-current" aria-label="Favorite" />
                          )}
                          <span className="min-w-0 flex-1 truncate">{item.title}</span>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {sample?.time ?? "Now"}
                          </span>
                        </DropdownMenuRadioItem>
                      );
                    })}
                  </DropdownMenuGroup>
                ),
            )}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={!thread}
        aria-label="Favorite thread"
        aria-pressed={!!thread?.pinned}
        onClick={() => {
          if (thread) session.togglePin(thread.id);
        }}
      >
        <Star className={cn(thread?.pinned && "fill-amber-400 text-amber-600")} />
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label="Conversation settings">
            <SlidersHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="reui-reference w-52">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Transcript</DropdownMenuLabel>
            <DropdownMenuCheckboxItem
              checked={settings.details}
              onCheckedChange={(details) => change({ details })}
            >
              Run details
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              checked={settings.timestamps}
              onCheckedChange={(timestamps) => change({ timestamps })}
            >
              Timestamps
            </DropdownMenuCheckboxItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>Density</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={settings.density}
              onValueChange={(value) => {
                if (value === "compact" || value === "comfortable") change({ density: value });
              }}
            >
              <DropdownMenuRadioItem value="comfortable">Comfortable</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="compact">Compact</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            disabled={!thread}
            onClick={() => {
              if (thread) chat.discard(thread.id);
            }}
          >
            Clear conversation
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}

export function AttachReference({ chat }: { chat: AssistantController }) {
  const input = useRef<HTMLInputElement>(null);
  const { draft } = chat;
  return (
    <>
      <input
        ref={input}
        hidden
        type="file"
        aria-label="Attach a local filename"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          if (file) {
            const name = file.name.replace(/[\r\n]/g, " ");
            draft.prepare(
              [draft.value, "[Filename only · " + name + "]"].filter(Boolean).join("\n"),
              draft.contextIds,
            );
          }
          event.currentTarget.value = "";
        }}
      />
      <Button
        type="button"
        aria-label="Attach a file"
        title="Only the filename is added. Files stay on this device."
        size="icon-xs"
        variant="ghost"
        onClick={() => input.current?.click()}
      >
        <Plus />
      </Button>
    </>
  );
}
