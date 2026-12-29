/** Free ReUI c-message-scroller-2/4, c-message-4 and c-bubble-2.
 * Keenthemes, MIT. See ../../components/reui/REUI-LICENSE.txt.
 */
import { AudioLines, Pencil, RefreshCw } from "lucide-react";
import { IconStack } from "@/components/reui/icon-stack";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Marker, MarkerContent } from "@/components/ui/marker";
import { Message, MessageContent, MessageFooter } from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Spinner } from "@/components/ui/spinner";
import { ComparisonCopy, ComparisonTip } from "./ai-chat-comparison-actions";
import { FollowUps, VoiceAnswer } from "./voice-answers";
import { MeetingChips } from "./voice-composer";
import type { VoiceController } from "./voice-controller";
import { answerText, type VoiceTurn } from "./voice-model";
import { VoiceTransport } from "./voice-transport";

function VoiceRequest({ chat, turn }: { chat: VoiceController; turn: VoiceTurn }) {
  const note = turn.seconds !== undefined;
  const label = note ? "Edit transcript" : "Edit message";
  return (
    <Message align="end">
      <MessageContent className="gap-1">
        <MeetingChips chat={chat} ids={turn.meta.contextIds} />
        <Bubble
          variant={note ? "muted" : "default"}
          align="end"
          className={note ? "w-full max-w-full" : "max-w-[95%]"}
        >
          <BubbleContent
            className={note ? "w-full py-3" : "whitespace-pre-wrap [overflow-wrap:anywhere]"}
          >
            {turn.seconds !== undefined && (
              <>
                <VoiceTransport chat={chat} id={turn.id} duration={turn.seconds} />
                <p className="mt-2.5 mb-1 text-xs text-muted-foreground">Transcription</p>
              </>
            )}
            <p>{turn.body}</p>
          </BubbleContent>
        </Bubble>
        <MessageFooter className="absolute end-2 -bottom-5 z-10 gap-1 rounded-full bg-muted px-1 py-0.5 text-muted-foreground ring-2 ring-background transition-opacity group-focus-within/message:opacity-100 group-hover/message:opacity-100 md:opacity-0">
          <ComparisonCopy text={turn.body} label={note ? "Copy transcript" : "Copy message"} />
          <ComparisonTip label={label}>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={label}
              disabled={chat.capturing}
              onClick={() => chat.draft.prepare(turn.body, turn.meta.contextIds)}
            >
              <Pencil />
            </Button>
          </ComparisonTip>
          <ComparisonTip label="Send again">
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Send again"
              disabled={chat.busy || chat.capturing}
              onClick={() => chat.submit(turn.body, turn)}
            >
              <RefreshCw />
            </Button>
          </ComparisonTip>
        </MessageFooter>
      </MessageContent>
    </Message>
  );
}

function VoiceResponse({
  chat,
  turn,
  latest,
}: {
  chat: VoiceController;
  turn: VoiceTurn;
  latest: boolean;
}) {
  const ready = turn.status === "complete";
  const stopped = turn.status === "stopped";
  const tools = (ready && turn.reply?.kind !== "plan") || stopped;
  return (
    <Message>
      <MessageContent>
        {turn.status === "pending" ? (
          <Marker>
            <Spinner />
            <MarkerContent>Reading the meeting notes</MarkerContent>
          </Marker>
        ) : (
          <VoiceAnswer chat={chat} turn={turn} />
        )}
        {tools && (
          <MessageFooter className="gap-1.5 p-0 text-muted-foreground transition-opacity group-focus-within/message:opacity-100 group-hover/message:opacity-100 md:opacity-0">
            <ComparisonCopy text={answerText(turn, chat.showSources)} />
            {turn.reply && (
              <ComparisonTip label="Answer again">
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Answer again"
                  disabled={chat.busy || chat.capturing}
                  onClick={() => chat.retry(turn.id)}
                >
                  <RefreshCw />
                </Button>
              </ComparisonTip>
            )}
          </MessageFooter>
        )}
        {latest && ready && turn.reply?.kind === "recap" && <FollowUps chat={chat} />}
      </MessageContent>
    </Message>
  );
}

export function VoiceTranscript({ chat }: { chat: VoiceController }) {
  const turns = chat.session.thread?.turns ?? [];
  if (!turns.length)
    return (
      <Empty className="min-h-0 px-5">
        <EmptyHeader>
          <IconStack>
            <AudioLines className="size-5" />
          </IconStack>
          <EmptyTitle>How can I help?</EmptyTitle>
          <EmptyDescription>
            Type a question or try a simulated voice note. This preview uses a local calendar and no
            microphone.
          </EmptyDescription>
        </EmptyHeader>
        <div className="flex flex-col gap-1.5">
          {["Find interview times", "Who is free at 3?", "Show Thursday’s agenda"].map((text) => (
            <Button
              key={text}
              variant="outline"
              size="sm"
              disabled={chat.capturing}
              onClick={() => chat.submit(text)}
            >
              {text}
            </Button>
          ))}
        </div>
      </Empty>
    );
  return (
    <MessageScrollerProvider key={chat.state.activeId} autoScroll defaultScrollPosition="end">
      <MessageScroller>
        <MessageScrollerViewport aria-label="Messages">
          <MessageScrollerContent aria-busy={chat.busy} className="gap-4 p-4 pb-6">
            <MessageScrollerItem>
              <Marker variant="separator">
                <MarkerContent>Today</MarkerContent>
              </Marker>
            </MessageScrollerItem>
            {turns.map((turn, index) => (
              <MessageScrollerItem
                key={turn.id}
                messageId={turn.id}
                className="relative [content-visibility:visible]"
              >
                {turn.role === "user" ? (
                  <VoiceRequest chat={chat} turn={turn} />
                ) : (
                  <VoiceResponse chat={chat} turn={turn} latest={index === turns.length - 1} />
                )}
              </MessageScrollerItem>
            ))}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton className="rounded-full shadow-sm" variant="outline" />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}
