import { useRef, useState } from "react";
import { Copy, SlidersHorizontal, SquarePen, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuCheckboxItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAssistant, type AssistantController } from "./assistant-controller";
import { AssistantMessages } from "./assistant-messages";
import { UndoThread } from "./assistant-history";
import { Composer } from "./assistant-composer";
import { docsProfile, retryQuestion } from "./assistant-docs-model";
import { DocumentationReply, Suggestions } from "./assistant-docs-reading";
import { transcript } from "./assistant-model";

function ArticlePage({
  open,
  toggle,
  buttonRef,
}: {
  open: boolean;
  toggle: () => void;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
}) {
  return (
    <main className="min-w-0 flex-1 overflow-y-auto">
      <header className="flex items-center gap-2 px-4 py-4 sm:px-6">
        <span className="truncate font-medium">Bricklane</span>
        <span className="size-1 rounded-full bg-muted-foreground/50" />
        <span className="text-muted-foreground">Docs</span>
        <Button
          ref={buttonRef}
          size="sm"
          variant={open ? "secondary" : "ghost"}
          aria-pressed={open}
          className="ms-auto"
          onClick={toggle}
        >
          Ask AI
        </Button>
      </header>
      <div className="mx-auto max-w-[42rem] space-y-8 px-6 pt-8 pb-12" aria-hidden="true">
        <div className="space-y-3">
          <Skeleton className="h-3 w-32 animate-none" />
          <Skeleton className="h-7 w-[46%] animate-none" />
          <Skeleton className="h-4 w-[72%] animate-none" />
        </div>
        {[
          [100, 100, 92, 67],
          [100, 83, 100, 50],
          [40, 60, 50, 67, 33],
          [36, 92, 100, 75],
          [28, 100, 100, 75, 41],
        ].map((widths, index) => (
          <div
            key={widths.join("-")}
            className={index === 2 ? "space-y-2.5 border-s ps-4" : "space-y-2.5"}
          >
            {widths.map((width, i) => (
              <Skeleton
                key={i}
                style={{ width: width + "%" }}
                className={index > 2 && i === 0 ? "h-5 animate-none" : "h-3.5 animate-none"}
              />
            ))}
          </div>
        ))}
        <Skeleton className="h-28 animate-none" />
        <Skeleton className="h-5 w-44 animate-none" />
      </div>
    </main>
  );
}

function DocsMenu({
  chat,
  reading,
  setReading,
}: {
  chat: AssistantController;
  reading: boolean;
  setReading: (value: boolean) => void;
}) {
  const thread = chat.session.thread;
  async function copy() {
    if (!thread) return;
    try {
      await navigator.clipboard.writeText(transcript(thread));
      toast.success("Transcript copied");
    } catch {
      toast.error("Could not copy the transcript");
    }
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-xs" aria-label="Assistant settings">
          <SlidersHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="reui-reference w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Answers</DropdownMenuLabel>
          <DropdownMenuCheckboxItem checked={reading} onCheckedChange={setReading}>
            <span className="grid gap-0.5">
              Show reading
              <span className="text-xs font-normal text-muted-foreground">
                Which articles each answer used
              </span>
            </span>
          </DropdownMenuCheckboxItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Conversation</DropdownMenuLabel>
          <DropdownMenuItem disabled={!thread} onClick={copy}>
            <Copy />
            Copy transcript
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            disabled={!thread}
            onClick={() => {
              if (thread) chat.discard(thread.id);
            }}
          >
            Clear conversation
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function DocsAssistant() {
  const chat = useAssistant(docsProfile);
  const [open, setOpen] = useState(true);
  const [reading, setReading] = useState(true);
  const mobile = useIsMobile();
  const opener = useRef<HTMLButtonElement>(null);
  const restore = () => window.requestAnimationFrame(() => opener.current?.focus());
  function close() {
    setOpen(false);
    if (!mobile) restore();
  }
  const panel = (
    <>
      <header className="flex shrink-0 items-center gap-1.5 p-3 ps-4 text-muted-foreground">
        <span className="me-auto font-medium text-foreground">Ask AI</span>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="New question"
          onClick={() => {
            chat.select("new");
            chat.draft.prepare("");
          }}
        >
          <SquarePen />
        </Button>
        <DocsMenu chat={chat} reading={reading} setReading={setReading} />
        <Button variant="ghost" size="icon-xs" aria-label="Hide the assistant" onClick={close}>
          <X />
        </Button>
      </header>
      <UndoThread chat={chat} />
      <AssistantMessages
        chat={chat}
        documentView
        primary
        className="gap-4"
        empty={
          <div className="grid gap-4">
            <h2 className="px-2 text-xl font-medium">How can I help?</h2>
            <Suggestions
              chat={chat}
              options={[
                retryQuestion,
                "Can I replay a failed event?",
                "How do I verify a signature?",
              ]}
            />
          </div>
        }
        answer={(item) => <DocumentationReply item={item} chat={chat} reading={reading} />}
      />
      <div className="shrink-0 p-4 pt-2">
        <Composer
          chat={chat}
          limit={1000}
          label="Ask about Bricklane"
          placeholder="Ask about Bricklane"
          sendLabel="Send question"
        />
      </div>
    </>
  );
  return (
    <div className="reui-reference flex h-dvh min-h-0 overflow-hidden bg-background text-sm">
      <ArticlePage open={open} toggle={() => setOpen(!open)} buttonRef={opener} />
      {mobile ? (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent
            className="reui-reference flex min-h-0 w-3/4 flex-col gap-0 p-0 text-sm data-[side=right]:w-3/4"
            showCloseButton={false}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              restore();
            }}
            onOpenAutoFocus={(e) => e.preventDefault()}
          >
            <SheetTitle className="sr-only">Ask AI</SheetTitle>
            <SheetDescription className="sr-only">
              Ask a question about the local docs.
            </SheetDescription>
            {panel}
          </SheetContent>
        </Sheet>
      ) : (
        open && (
          <aside
            aria-label="Ask AI"
            className="flex min-h-0 w-[26rem] min-w-0 shrink-0 flex-col border-s"
          >
            {panel}
          </aside>
        )
      )}
    </div>
  );
}
