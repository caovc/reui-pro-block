// Free ReUI c-message-scroller-2, c-message-4/7 and c-bubble-1 compositions,
// shared with ai-chat-transcript. MIT (c) Keenthemes, see REUI-LICENSE.txt.
import type { ReactNode } from "react";
import { RotateCcw, ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Message, MessageContent, MessageFooter } from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { ComparisonCopy } from "./ai-chat-comparison-actions";
import { cn } from "@/lib/utils";
import type { ChatTurn } from "./ai-chat-session";
import type { AssistantController } from "./assistant-controller";
import { displayedText, type ResponsePlan } from "./assistant-model";

export function ReplyActions({
  chat,
  turn,
  variant = "answer",
  copyText,
  className,
  children,
}: {
  chat: AssistantController;
  turn: ChatTurn;
  variant?: "answer" | "reply" | "popup";
  copyText?: string;
  className?: string;
  children?: ReactNode;
}) {
  const { session } = chat;
  const run = variant === "reply";
  const brief = run || variant === "popup";
  return (
    <MessageFooter className={cn("flex-wrap gap-1 p-0 text-muted-foreground", className)}>
      <ComparisonCopy
        text={copyText ?? displayedText(turn)}
        label={run ? "Copy reply" : "Copy answer"}
      />
      {variant !== "popup" && (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          disabled={!!session.pending}
          aria-label={run ? "Retry reply" : "Answer again"}
          title="Try again"
          onClick={() => session.regenerate(turn.id)}
        >
          <RotateCcw />
        </Button>
      )}
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-pressed={turn.vote === "up"}
        aria-label={brief ? "Helpful" : "This answer helped"}
        onClick={() => session.vote(turn.id, "up")}
        className="aria-pressed:bg-accent aria-pressed:text-foreground"
      >
        <ThumbsUp />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-pressed={turn.vote === "down"}
        aria-label={brief ? "Not helpful" : "This answer missed"}
        onClick={() => session.vote(turn.id, "down")}
        className="aria-pressed:bg-accent aria-pressed:text-foreground"
      >
        <ThumbsDown />
      </Button>
      {children}
    </MessageFooter>
  );
}

export type AssistantReply = {
  turn: ChatTurn;
  plan: ResponsePlan;
  text: string;
  complete: boolean;
  last: boolean;
  index: number;
};

export function AssistantMessages({
  chat,
  answer,
  empty,
  className,
  primary = false,
  times = false,
  documentView = false,
  children,
}: {
  chat: AssistantController;
  answer: (item: AssistantReply) => ReactNode;
  empty?: ReactNode;
  className?: string;
  primary?: boolean;
  times?: boolean;
  documentView?: boolean;
  children?: ReactNode;
}) {
  const { session, profile } = chat;
  const turns = session.thread?.turns ?? [];
  const latest = turns.at(-1);
  return (
    <MessageScrollerProvider
      key={session.state.activeId}
      autoScroll
      defaultScrollPosition="end"
      scrollMargin={16}
    >
      <MessageScroller className="h-auto min-h-0 flex-1">
        <MessageScrollerViewport aria-label="Messages">
          <MessageScrollerContent
            role="log"
            aria-label="Conversation"
            aria-busy={!!session.pending}
            className={cn("mx-auto w-full max-w-3xl gap-5 px-4 py-5", className)}
          >
            {documentView && turns.length > 0 && (
              <div className="flex items-center gap-3 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
                Today
              </div>
            )}
            {!turns.length
              ? empty
              : turns.map((turn, index) => {
                  const isUser = turn.role === "user";
                  const prompt = turns[index - 1]?.body ?? "";
                  const text = displayedText(turn);
                  const complete = turn.status === "complete";
                  return (
                    <MessageScrollerItem key={turn.id} messageId={turn.id} scrollAnchor={isUser}>
                      <Message align={isUser && !documentView ? "end" : "start"}>
                        <MessageContent className="min-w-0 gap-2">
                          {isUser ? (
                            <>
                              <Bubble
                                align={documentView ? "start" : "end"}
                                variant={primary ? "default" : "muted"}
                                className={documentView ? "max-w-[80%]" : "max-w-[90%]"}
                              >
                                <BubbleContent className="px-3 py-2 leading-relaxed whitespace-pre-wrap wrap-anywhere">
                                  {turn.body}
                                </BubbleContent>
                              </Bubble>
                              {times && (
                                <span className="self-end text-xs text-muted-foreground tabular-nums">
                                  14:{String((41 + index * 4) % 60).padStart(2, "0")}
                                </span>
                              )}
                            </>
                          ) : (
                            <>
                              {answer({
                                turn,
                                plan: profile.respond(prompt, turn.meta, turn.version),
                                text,
                                complete,
                                last: turn === latest,
                                index,
                              })}
                              {turn.status === "stopped" && (
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <span role="status">Reply stopped</span>
                                  <Button
                                    variant="ghost"
                                    size="xs"
                                    type="button"
                                    disabled={!!session.pending}
                                    onClick={() => session.regenerate(turn.id)}
                                  >
                                    Try again
                                  </Button>
                                </div>
                              )}
                            </>
                          )}
                        </MessageContent>
                      </Message>
                    </MessageScrollerItem>
                  );
                })}
            {children}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton variant="outline" className="rounded-full shadow-sm" />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}
