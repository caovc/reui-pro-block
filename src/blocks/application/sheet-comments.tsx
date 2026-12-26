import { useEffect, useId, useReducer, useRef, useState, type ReactNode } from "react";
import {
  AtSign,
  Check,
  CheckCheck,
  Copy,
  Download,
  Ellipsis,
  Filter,
  Link2,
  MessageSquare,
  Paperclip,
  Reply,
  RotateCcw,
  Smile,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentTitle,
} from "@/components/ui/attachment";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { Item } from "@/components/ui/item";
import {
  Message,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from "@/components/ui/message";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";
import { demoAvatar } from "@/lib/demo-artwork";
import { CopyValue } from "./technical-inspector";
import {
  initialThread,
  participants,
  threadLink,
  updateThread,
  type ThreadComment,
} from "./sheet-activity-model";

function FileChip({ file, remove }: { file: File; remove?: () => void }) {
  function download() {
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = file.name;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <Attachment size="xs" className="max-w-full min-w-0">
      <Paperclip className="size-3.5 shrink-0" />
      <AttachmentContent>
        <AttachmentTitle title={file.name}>{file.name}</AttachmentTitle>
      </AttachmentContent>
      <AttachmentActions>
        <AttachmentAction
          aria-label={remove ? "Remove attachment" : "Download " + file.name}
          type="button"
          onClick={remove ?? download}
        >
          {remove ? <X /> : <Download />}
        </AttachmentAction>
      </AttachmentActions>
    </Attachment>
  );
}

function CommentAction({
  label,
  icon,
  pressed,
  action,
}: {
  label: string;
  icon: ReactNode;
  pressed?: boolean;
  action: () => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-xs"
          type="button"
          aria-label={label}
          aria-pressed={pressed}
          className="aria-pressed:bg-muted aria-pressed:text-foreground"
          onClick={action}
        >
          {icon}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function Quote({ comment }: { comment?: ThreadComment }) {
  return (
    <blockquote className="min-w-0 flex-1 space-y-0.5 border-l-2 pl-2 text-xs text-muted-foreground">
      {comment ? (
        <>
          <p className="font-medium text-foreground">{comment.author}</p>
          <p className="line-clamp-2 wrap-anywhere">{comment.body || comment.attachment?.name}</p>
        </>
      ) : (
        "Original comment deleted"
      )}
    </blockquote>
  );
}

function Composer({
  reply,
  cancelReply,
  send,
  close,
}: {
  reply?: ThreadComment;
  cancelReply: () => void;
  send: (body: string, file?: File) => void;
  close: () => void;
}) {
  const input = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File>();
  const ready = !!body.trim() || !!file;
  const replyId = reply?.id;
  useEffect(() => {
    if (replyId) input.current?.focus();
  }, [replyId]);
  function reset() {
    setFile(undefined);
    setBody("");
    cancelReply();
    input.current?.focus();
  }
  function insert(value: string) {
    const start = input.current?.selectionStart ?? body.length;
    const end = input.current?.selectionEnd ?? start;
    const text = (start > 0 && !/\s$/.test(body.slice(0, start)) ? " " : "") + value + " ";
    setBody(body.slice(0, start) + text + body.slice(end));
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(start + text.length, start + text.length);
    });
  }
  return (
    <form
      className="max-h-[55dvh] shrink-0 overflow-y-auto border-t p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!ready) return;
        send(body, file);
        reset();
      }}
    >
      <InputGroup className="rounded-xl">
        {(reply || file) && (
          <InputGroupAddon align="block-start" className="min-w-0 flex-col items-stretch gap-2">
            {reply && (
              <div className="flex w-full min-w-0 items-start gap-1">
                <Quote comment={reply} />
                <InputGroupButton aria-label="Cancel reply" size="icon-xs" onClick={cancelReply}>
                  <X />
                </InputGroupButton>
              </div>
            )}
            {file && <FileChip file={file} remove={() => setFile(undefined)} />}
          </InputGroupAddon>
        )}
        <InputGroupTextarea
          ref={input}
          aria-label="Add comment"
          placeholder="Add a comment…"
          rows={2}
          value={body}
          className="min-h-14 max-h-32"
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              (event.metaKey || event.ctrlKey) &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <InputGroupAddon align="block-end" className="flex-wrap justify-between gap-1.5 px-2 pb-2">
          <div className="flex items-center gap-0.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <InputGroupButton size="icon-xs" aria-label="Add emoji">
                  <Smile />
                </InputGroupButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" side="top">
                {["🎉", "👍", "💡", "✅", "❤️"].map((symbol) => (
                  <DropdownMenuItem key={symbol} onSelect={() => insert(symbol)}>
                    {symbol}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <InputGroupButton size="icon-xs" aria-label="Mention teammate">
                  <AtSign />
                </InputGroupButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" side="top">
                {participants.map((name) => (
                  <DropdownMenuItem key={name} onSelect={() => insert("@" + name)}>
                    {name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <InputGroupButton
              size="icon-xs"
              aria-label="Attach file"
              onClick={() => fileInput.current?.click()}
            >
              <Paperclip />
            </InputGroupButton>
            <input
              type="file"
              hidden
              ref={fileInput}
              onChange={(event) => {
                if (event.target.files?.[0]) setFile(event.target.files[0]);
                event.target.value = "";
              }}
            />
          </div>
          <div className="ml-auto flex gap-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => (body || file || reply ? reset() : close())}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!ready}>
              Post Comment
            </Button>
          </div>
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}

export default function CommentsSheet({ onClose }: { block: BlockMeta; onClose: () => void }) {
  const prefix = useId();
  const [state, dispatch] = useReducer(updateThread, undefined, initialThread);
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [replyId, setReply] = useState<string>();
  const [copy, setCopy] = useState<{ title: string; value: string }>();
  const [target, setTarget] = useState(() =>
    new URLSearchParams(window.location.search).get("comment"),
  );
  const reply = state.comments.find((comment) => comment.id === replyId);
  const visible = state.comments.filter((comment) => !onlyOpen || !comment.resolved);
  const allResolved = !state.comments.some((comment) => !comment.resolved);
  useEffect(() => {
    if (target) document.getElementById(prefix + target)?.scrollIntoView({ block: "nearest" });
  }, [target, prefix]);
  function copyLink(id?: string) {
    setCopy({
      title: id ? "Copy comment link" : "Copy thread link",
      value: threadLink(window.location.href, id),
    });
  }
  return (
    <>
      <div className="flex shrink-0 items-center gap-2 border-b p-3">
        <h3 className="min-w-0 truncate text-sm font-medium">
          {onlyOpen ? "Open comments" : "All comments"}
        </h3>
        <Badge variant="outline" aria-live="polite" aria-atomic>
          {visible.length}
        </Badge>
        <Button
          variant="ghost"
          size="icon-sm"
          type="button"
          className="ml-auto aria-pressed:bg-muted"
          aria-label="Show open comments"
          title={onlyOpen ? "Show all comments" : "Show open comments"}
          aria-pressed={onlyOpen}
          onClick={() => setOnlyOpen(!onlyOpen)}
        >
          <Filter />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label="Open comment actions">
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => copyLink()}>
              <Link2 />
              Copy thread link
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={!state.comments.length}
              onSelect={() => dispatch({ type: "resolve-all", resolved: !allResolved })}
            >
              <CheckCheck />
              {allResolved ? "Reopen all" : "Mark all resolved"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {state.removed && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 border-b px-4 py-2 text-sm"
        >
          Comment deleted
          <Button
            variant="outline"
            size="sm"
            type="button"
            onClick={() => dispatch({ type: "undo" })}
          >
            Undo
          </Button>
        </div>
      )}
      <ScrollArea className="min-h-0 min-w-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:block!">
        <MessageGroup className="gap-3 p-3" role="list" aria-label="Checkout review">
          {visible.map((comment) => {
            const { id, author, resolved, reacted, reactions } = comment;
            const react = () => dispatch({ type: "react", id });
            const local = id.startsWith("local-");
            return (
              <Item
                asChild
                variant="outline"
                size="xs"
                key={id}
                className="min-w-0 items-start p-2.5 data-[current=true]:border-primary/50"
              >
                <Message id={prefix + id} data-current={target === id} role="listitem">
                  <Avatar className="size-6 shrink-0">
                    <AvatarImage src={demoAvatar(author)} alt="" />
                    <AvatarFallback>
                      {author
                        .split(" ")
                        .map((part) => part[0])
                        .join("")}
                    </AvatarFallback>
                  </Avatar>
                  <MessageContent className="flex-1 gap-1">
                    <MessageHeader className="flex-wrap gap-x-2 gap-y-1 px-0">
                      <span className="text-sm text-foreground">{author}</span>
                      <span className="font-normal">{comment.time}</span>
                      {resolved && (
                        <Badge variant="success-light" size="sm">
                          Resolved
                        </Badge>
                      )}
                    </MessageHeader>
                    {comment.replyTo && (
                      <Quote comment={state.comments.find((item) => item.id === comment.replyTo)} />
                    )}
                    {comment.body && (
                      <p className="text-sm wrap-anywhere whitespace-pre-wrap">{comment.body}</p>
                    )}
                    {comment.attachment && <FileChip file={comment.attachment} />}
                    <MessageFooter className="flex-wrap gap-0.5 px-0">
                      {reactions > 0 && (
                        <Button
                          size="xs"
                          variant="outline"
                          type="button"
                          className="h-5 rounded-full px-1.5 text-xs aria-pressed:bg-muted"
                          aria-label={reactions + " reactions"}
                          aria-pressed={reacted}
                          onClick={react}
                        >
                          <Smile />
                          {reactions}
                        </Button>
                      )}
                      <div className="ml-auto flex items-center gap-0.5">
                        <CommentAction label="Reply" icon={<Reply />} action={() => setReply(id)} />
                        <CommentAction
                          label="React"
                          pressed={reacted}
                          icon={<Smile />}
                          action={react}
                        />
                        <CommentAction
                          label={resolved ? "Reopen" : "Resolve"}
                          icon={resolved ? <RotateCcw /> : <Check />}
                          action={() => dispatch({ type: "resolve", id })}
                        />
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              type="button"
                              size="icon-xs"
                              aria-label="More comment actions"
                            >
                              <Ellipsis />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {local ? (
                              <DropdownMenuItem
                                disabled={!comment.body}
                                onSelect={() =>
                                  setCopy({ title: "Copy comment", value: comment.body })
                                }
                              >
                                <Copy />
                                Copy comment
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem onSelect={() => copyLink(id)}>
                                <Link2 />
                                Copy comment link
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() => {
                                if (replyId === id) setReply(undefined);
                                dispatch({ type: "remove", id });
                              }}
                            >
                              <Trash2 />
                              Delete comment
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </MessageFooter>
                  </MessageContent>
                </Message>
              </Item>
            );
          })}
        </MessageGroup>
        {!visible.length && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MessageSquare />
              </EmptyMedia>
              <EmptyTitle>{onlyOpen ? "No open comments" : "No comments yet"}</EmptyTitle>
              <EmptyDescription>
                {onlyOpen
                  ? "Every visible conversation is resolved."
                  : "Post a message to start the review."}
              </EmptyDescription>
            </EmptyHeader>
            {onlyOpen && (
              <Button type="button" variant="outline" onClick={() => setOnlyOpen(false)}>
                Show all comments
              </Button>
            )}
          </Empty>
        )}
      </ScrollArea>
      <Composer
        reply={reply}
        cancelReply={() => setReply(undefined)}
        close={onClose}
        send={(body, attachment) => {
          dispatch({ type: "post", body, attachment, replyTo: reply?.id });
          setTarget("local-" + state.sequence);
        }}
      />
      <Dialog
        open={!!copy}
        onOpenChange={(open) => {
          if (!open) setCopy(undefined);
        }}
      >
        {copy && (
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{copy.title}</DialogTitle>
              <DialogDescription>
                Use the copy button or select the text manually.
              </DialogDescription>
            </DialogHeader>
            <div className="flex min-w-0 items-center gap-2">
              <Input
                aria-label="Text to copy"
                readOnly
                value={copy.value}
                onFocus={(event) => event.target.select()}
              />
              <CopyValue label="Copy to clipboard" value={copy.value} />
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
