import {
  Archive,
  Clipboard,
  EllipsisVertical,
  ExternalLink,
  MessageSquare,
  MessageSquarePlus,
} from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCopyToClipboard } from "./empty-variants/team-setup/free/use-copy-to-clipboard";
import { activityLink, type TeamEvent } from "./history-team-model";
import { ActivityRow } from "./history-updates";
import { updateThread, type ThreadState } from "./sheet-activity-model";

type View = "details" | "link" | "follow";
const blankThread: ThreadState = { comments: [], sequence: 1 };

export function TeamRow({
  item,
  index,
  thread = blankThread,
  onThread,
  archive,
  expanded,
  children,
}: {
  item: TeamEvent;
  index: number;
  thread?: ThreadState;
  onThread: (state: ThreadState) => void;
  archive: () => void;
  expanded: boolean;
  children: ReactNode;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLButtonElement | null>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const pending = useRef(false);
  const [view, setView] = useState<View | null>(() =>
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("activity") === item.id
      ? "details"
      : null,
  );
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);
  const { copyToClipboard } = useCopyToClipboard({ timeout: 0, onCopy: () => setCopied(true) });
  const link = typeof window === "undefined" ? "" : activityLink(window.location.href, item.id);

  function show(mode: View, message?: HTMLButtonElement) {
    pending.current = !message;
    returnTo.current = message ?? trigger.current;
    if (mode === "link") {
      setCopied(false);
      if (typeof navigator.clipboard?.writeText === "function") copyToClipboard(link);
    }
    setView(mode);
  }

  function close() {
    const current = new URL(window.location.href);
    if (current.searchParams.get("activity") === item.id) {
      current.searchParams.delete("activity");
      window.history.replaceState(window.history.state, "", current.href);
    }
    setDraft("");
    setView(null);
  }

  const menu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          ref={trigger}
          data-team-action={item.id}
          size="icon-xs"
          variant="ghost"
          className="-mt-0.5 -me-1.5 text-muted-foreground"
          aria-label={"Open actions for " + item.title}
        >
          <EllipsisVertical className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-48"
        onCloseAutoFocus={(event) => {
          if (pending.current) event.preventDefault();
          pending.current = false;
        }}
      >
        <DropdownMenuItem onSelect={() => show("details")}>
          <ExternalLink />
          Open
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => show("link")}>
          <Clipboard />
          Copy Activity Link
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => show("follow")}>
          <MessageSquarePlus />
          Add Follow-Up
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={archive}>
          <Archive />
          Archive Update
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <ActivityRow
      step={index + 1}
      avatar={item.person ? item.user : undefined}
      title={
        <>
          <span className="font-medium text-foreground">{item.user}</span> {item.action}{" "}
          <span className="font-medium text-foreground">{item.title}</span>
        </>
      }
      menu={menu}
    >
      {item.message ? (
        <Button
          variant="outline"
          className="h-auto max-w-full justify-start gap-2 py-1.5 text-start whitespace-normal"
          onClick={(event) =>
            show(item.message?.[1] === "Open" ? "details" : "follow", event.currentTarget)
          }
        >
          <MessageSquare className="size-3.5" />
          <span>{expanded ? item.message[0] : item.summary}</span>
          <span className="ms-auto text-xs text-foreground">
            {expanded ? item.message[1] : "View"}
          </span>
        </Button>
      ) : (
        <p>{item.summary}</p>
      )}
      {children}
      {thread.comments.length > 0 && (
        <button
          type="button"
          className="block max-w-full text-start text-xs font-medium wrap-anywhere text-foreground hover:underline"
          onClick={(event) => show("details", event.currentTarget)}
        >
          {thread.comments.length} {thread.comments.length === 1 ? "follow-up" : "follow-ups"} ·{" "}
          {thread.comments[0].body}
        </button>
      )}

      <Dialog
        open={view !== null}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <DialogContent
          className="max-h-[90dvh] overflow-y-auto sm:max-w-md"
          onOpenAutoFocus={(event) => {
            if (view === "follow") {
              event.preventDefault();
              composer.current?.focus();
            }
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            (returnTo.current ?? trigger.current)?.focus();
          }}
        >
          <DialogHeader className="pe-5">
            <DialogTitle>
              {view === "link"
                ? "Copy Activity Link"
                : view === "follow"
                  ? "Add Follow-Up"
                  : item.title}
            </DialogTitle>
            <DialogDescription>
              {view !== "details" && item.title + " · "}
              {item.user} · {item.time}
            </DialogDescription>
          </DialogHeader>
          {view === "link" ? (
            <>
              <Input
                aria-label="Activity link"
                value={link}
                readOnly
                onFocus={(event) => event.currentTarget.select()}
              />
              <p role="status" className="text-xs text-muted-foreground">
                {copied
                  ? "Activity link copied."
                  : "Select and copy this link to open the activity."}
              </p>
              <DialogFooter>
                <DialogClose asChild>
                  <Button>Done</Button>
                </DialogClose>
              </DialogFooter>
            </>
          ) : (
            <>
              <p>{item.summary}</p>
              {view === "details" && (
                <>
                  {item.meeting && (
                    <p>
                      {item.meeting.date} · {item.meeting.time}
                    </p>
                  )}
                  {item.files?.map((file) => (
                    <p key={file.name} className="text-xs">
                      {file.name}
                    </p>
                  ))}
                  {thread.comments.map((comment) => (
                    <blockquote
                      key={comment.id}
                      className="space-y-1 border-s-2 ps-3 text-sm wrap-anywhere whitespace-pre-wrap"
                    >
                      <p className="text-xs font-medium text-muted-foreground">
                        {comment.author} · {comment.time}
                      </p>
                      {comment.body}
                    </blockquote>
                  ))}
                </>
              )}
              {view === "follow" ? (
                <>
                  <Label htmlFor={"note-" + item.id}>Follow-up note</Label>
                  <Textarea
                    ref={composer}
                    id={"note-" + item.id}
                    maxLength={500}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    className="max-h-48"
                  />
                  <p className="text-xs text-muted-foreground">Only visible in this preview.</p>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button variant="outline">Cancel</Button>
                    </DialogClose>
                    <Button
                      disabled={!draft.trim()}
                      onClick={() => {
                        onThread(updateThread(thread, { type: "post", body: draft }));
                        close();
                      }}
                    >
                      Save follow-up
                    </Button>
                  </DialogFooter>
                </>
              ) : (
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">Done</Button>
                  </DialogClose>
                  <Button
                    onClick={() => {
                      setView("follow");
                      requestAnimationFrame(() => composer.current?.focus());
                    }}
                  >
                    Add Follow-Up
                  </Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </ActivityRow>
  );
}
