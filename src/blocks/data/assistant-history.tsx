// ReUI Popover, Tabs, Item and Input Group with local thread actions.
import { useRef, useState, type ReactElement } from "react";
import { Check, MessageSquarePlus, Pin, PinOff, Search, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupInput, InputGroupAddon } from "@/components/ui/input-group";
import { Item, ItemContent, ItemGroup } from "@/components/ui/item";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { AssistantController } from "./assistant-controller";
import { threadGroups } from "./assistant-model";

export function UndoThread({ chat }: { chat: AssistantController }) {
  if (!chat.removed) return null;
  return (
    <div role="status" className="flex items-center gap-2 border-b bg-muted/50 px-3 py-1.5 text-xs">
      <span className="flex-1">Chat deleted.</span>
      <Button variant="outline" size="xs" onClick={chat.undo}>
        Undo
      </Button>
      <Button variant="ghost" size="icon-xs" aria-label="Dismiss" onClick={chat.dismissUndo}>
        <X />
      </Button>
    </div>
  );
}

const sections = ["All", "Pinned", "Today", "Earlier"];
export function HistoryPicker({
  chat,
  children,
  align = "start",
  compact = false,
  onVisibilityChange,
}: {
  chat: AssistantController;
  children: ReactElement;
  align?: "start" | "end";
  compact?: boolean;
  onVisibilityChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const escape = useRef(false);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const { session, profile } = chat;
  const groups = threadGroups(session.state.threads, filter, compact ? "" : query).flatMap(
    (section) => {
      if (!compact || section.group !== "Earlier") return [section];
      const yesterday = new Set(
        profile.samples.filter((sample) => sample.time === "Yesterday").map((sample) => sample.id),
      );
      return [
        {
          group: "Yesterday",
          entries: section.entries.filter((thread) => yesterday.has(thread.id)),
        },
        {
          group: "Earlier",
          entries: section.entries.filter((thread) => !yesterday.has(thread.id)),
        },
      ].filter(({ entries }) => entries.length);
    },
  );
  function go(id: string) {
    chat.select(id);
    setOpen(false);
    onVisibilityChange?.(false);
  }
  return (
    <Popover
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        onVisibilityChange?.(value);
        if (value) {
          escape.current = false;
          setFilter("All");
          setQuery("");
        }
      }}
    >
      <PopoverTrigger ref={trigger} asChild>
        {children}
      </PopoverTrigger>
      <PopoverContent
        align={align}
        collisionPadding={12}
        aria-label="Chat history"
        onEscapeKeyDown={() => {
          escape.current = true;
        }}
        onCloseAutoFocus={(event) => {
          if (!escape.current) return;
          event.preventDefault();
          trigger.current?.focus({ preventScroll: true });
          escape.current = false;
        }}
        className={cn(
          "reui-reference flex max-h-[min(34rem,75dvh)] w-[min(23rem,calc(100vw-1.5rem))] flex-col gap-2 overflow-hidden p-2",
          compact && "w-[min(21rem,calc(100vw-1.5rem))] px-0 py-1",
        )}
      >
        {!compact && (
          <InputGroup>
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search chats"
              placeholder="Search chats"
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
            />
          </InputGroup>
        )}
        <Tabs
          value={filter}
          onValueChange={setFilter}
          className={cn("flex min-h-0 flex-col gap-2", compact && "gap-0")}
        >
          <TabsList
            aria-label="Filter history"
            variant={compact ? "line" : "default"}
            className={
              compact
                ? "h-10 w-full shrink-0 justify-start gap-2 border-b px-3"
                : "grid w-full grid-cols-4"
            }
          >
            {sections.map((tab) => (
              <TabsTrigger
                key={tab}
                value={tab}
                className={cn("min-w-0 px-1 text-xs", compact && "flex-none text-sm")}
              >
                {tab}
              </TabsTrigger>
            ))}
          </TabsList>
          {!compact && (
            <Button variant="ghost" className="w-full justify-start" onClick={() => go("new")}>
              <MessageSquarePlus /> New chat
            </Button>
          )}
          {open && <UndoThread chat={chat} />}
          {sections.map((tab) => (
            <TabsContent
              className={cn("min-h-0 overflow-y-auto", compact && "px-2")}
              key={tab}
              value={tab}
            >
              {groups.length === 0 && (
                <p role="status" className="py-6 text-center text-sm text-muted-foreground">
                  No matching chats
                </p>
              )}
              {groups.map(({ group, entries }) => (
                <section key={group} aria-label={group}>
                  <p className="px-2 py-1 text-xs font-medium text-muted-foreground">{group}</p>
                  <ItemGroup className="gap-0">
                    {entries.map((thread) => {
                      const selected = session.state.activeId === thread.id;
                      const time =
                        profile.samples.find((row) => row.id === thread.id)?.time ?? "Now";
                      const title = thread.title;
                      return (
                        <Item
                          key={thread.id}
                          className={cn(
                            "group/line flex-nowrap gap-1 rounded-md border-0 p-0.5 hover:bg-accent",
                            compact && "relative focus-within:bg-accent",
                          )}
                        >
                          <ItemContent className="min-w-0">
                            <Button
                              variant="ghost"
                              className={cn(
                                "w-full min-w-0 justify-start gap-1 px-1 text-start text-xs",
                                compact && "h-7 gap-3 text-[13px] font-normal",
                              )}
                              aria-current={selected ? "true" : undefined}
                              onClick={() => go(thread.id)}
                            >
                              <span className="min-w-0 truncate">{title}</span>
                              {selected && <Check />}
                              <span
                                className={cn(
                                  "ms-auto shrink-0 text-muted-foreground",
                                  compact &&
                                    "text-xs md:min-w-12 md:text-end md:group-focus-within/line:opacity-0 md:group-hover/line:opacity-0",
                                )}
                              >
                                {time}
                              </span>
                            </Button>
                          </ItemContent>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            aria-label={(thread.pinned ? "Unpin " : "Pin ") + title}
                            aria-pressed={compact ? thread.pinned : undefined}
                            className={
                              compact
                                ? "md:absolute md:end-7 md:opacity-0 md:group-focus-within/line:opacity-100 md:group-hover/line:opacity-100"
                                : undefined
                            }
                            onClick={() => session.togglePin(thread.id)}
                          >
                            {thread.pinned ? <PinOff /> : <Pin />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            aria-label={"Delete " + title}
                            className={
                              compact
                                ? "md:absolute md:end-1 md:opacity-0 md:group-focus-within/line:opacity-100 md:group-hover/line:opacity-100"
                                : undefined
                            }
                            onClick={() => chat.discard(thread.id)}
                          >
                            <Trash2 />
                          </Button>
                        </Item>
                      );
                    })}
                  </ItemGroup>
                </section>
              ))}
            </TabsContent>
          ))}
        </Tabs>
      </PopoverContent>
    </Popover>
  );
}
