/** Corner Chat Popup, composed from free ReUI c-card-1, c-alert-dialog-1,
 * c-tooltip-3 and the same free chat building blocks as the other assistants.
 * MIT, Keenthemes. See ../../components/reui/REUI-LICENSE.txt.
 */
import { useId, useReducer, useRef, useState } from "react";
import {
  ChevronUp,
  History,
  Maximize2,
  Minimize2,
  Minus,
  Sparkles,
  SquarePen,
  X,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useMotionPolicy } from "@/components/ui/motion-policy";
import { Separator } from "@/components/ui/separator";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockProps } from "@/data/types";
import { cn } from "@/lib/utils";
import { ComparisonTip } from "./ai-chat-comparison-actions";
import { useAssistant } from "./assistant-controller";
import { HistoryPicker } from "./assistant-history";
import { PopupComposer } from "./assistant-popup-context";
import { changePopup, initialPopup, minimizedStatus, popupProfile } from "./assistant-popup-model";
import { HealthPage } from "./assistant-popup-page";
import { PopupConversation } from "./assistant-popup-reply";
import "../reference.css";

export default function AssistantPopup({ block }: BlockProps) {
  const chat = useAssistant(popupProfile);
  const [view, dispatch] = useReducer(changePopup, initialPopup);
  const [confirm, setConfirm] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const end = useRef<HTMLButtonElement>(null);
  const collapse = useRef<HTMLButtonElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const descriptionId = useId();
  const motionReduced = useMotionPolicy();
  const bar = view.mode === "bar";
  const status = minimizedStatus(view, chat.session.thread?.turns);
  const confirmEnd = !!chat.session.pending || !!chat.draft.value.trim();

  function focusQuestion() {
    requestAnimationFrame(() =>
      surface.current?.querySelector("textarea")?.focus({ preventScroll: true }),
    );
  }
  function newChat() {
    chat.select("new");
    chat.draft.setContextIds(["page"]);
    focusQuestion();
  }
  function close() {
    chat.select("new");
    chat.draft.setContextIds(["page"]);
    chat.dismissUndo();
    dispatch({ type: "end" });
    requestAnimationFrame(() => launcher.current?.focus({ preventScroll: true }));
  }
  function toggleBar() {
    if (bar) {
      dispatch({ type: "restore" });
      focusQuestion();
    } else {
      dispatch({ type: "minimize", pending: chat.session.pending?.turn.id });
      requestAnimationFrame(() => collapse.current?.focus({ preventScroll: true }));
    }
  }
  const toggleLabel = bar ? "Restore chat" : "Minimize chat";
  return (
    <TooltipProvider>
      <div
        className="reui-reference min-h-dvh bg-background text-foreground"
        aria-label={block.name}
      >
        <HealthPage />
        {view.mode === "closed" ? (
          <Button
            ref={launcher}
            size="sm"
            aria-haspopup="dialog"
            className="fixed end-4 bottom-4 z-30 gap-1 rounded-full text-xs"
            onClick={() => {
              dispatch({ type: "restore" });
              focusQuestion();
            }}
          >
            <Sparkles className="size-3.5" />
            Ask AI
          </Button>
        ) : (
          <Card
            ref={surface}
            role={bar ? "region" : "dialog"}
            aria-label="Bricklane Chat"
            aria-describedby={bar ? undefined : descriptionId}
            className={cn(
              "fixed end-4 bottom-4 z-30 w-[min(26rem,calc(100%-2rem))] min-w-0 gap-0 rounded-2xl py-0 shadow-md",
              bar ? "h-12" : "h-[calc(100dvh-2rem)]",
              !bar && !view.expanded && "sm:h-[min(40rem,calc(100dvh-2rem))]",
              !motionReduced && "motion-safe:transition-[height] motion-safe:duration-200",
            )}
            onKeyDown={(event) => {
              if (
                event.key === "Escape" &&
                !event.defaultPrevented &&
                !event.nativeEvent.isComposing &&
                !bar &&
                event.currentTarget.contains(event.target as Node)
              ) {
                event.preventDefault();
                toggleBar();
              }
            }}
          >
            <CardHeader className="flex h-12 shrink-0 items-center gap-2 ps-3 pe-2 min-[360px]:ps-4 min-[360px]:pe-3">
              <h2 className="truncate text-[13px] leading-5 font-medium min-[360px]:text-sm">
                Bricklane Chat
              </h2>
              <Badge variant="outline">Beta</Badge>
              {bar ? (
                <span role="status" className="flex min-w-0">
                  {status && (
                    <Badge variant="secondary" className="max-w-full overflow-hidden text-ellipsis">
                      {status}
                    </Badge>
                  )}
                </span>
              ) : (
                <span className="sr-only" id={descriptionId}>
                  Answers from API Health and what you attach.
                </span>
              )}
              <div className="ms-auto flex shrink-0 items-center gap-0.5 text-muted-foreground [&_svg]:size-3.5">
                {!bar && (
                  <>
                    <ComparisonTip label="New chat">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="New chat"
                        disabled={!chat.session.thread}
                        onClick={newChat}
                      >
                        <SquarePen />
                      </Button>
                    </ComparisonTip>
                    <HistoryPicker chat={chat} compact align="end">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Chat history"
                        title="Chat history"
                      >
                        <History />
                      </Button>
                    </HistoryPicker>
                    <Separator orientation="vertical" decorative={false} className="mx-0.5 h-4!" />
                  </>
                )}
                <ComparisonTip label={view.expanded && !bar ? "Collapse chat" : "Expand chat"}>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label="Expand chat"
                    className="max-sm:hidden"
                    aria-pressed={view.expanded && !bar}
                    onClick={() => {
                      dispatch({ type: "expand" });
                      if (bar) focusQuestion();
                    }}
                  >
                    {view.expanded && !bar ? <Minimize2 /> : <Maximize2 />}
                  </Button>
                </ComparisonTip>
                <ComparisonTip label={toggleLabel}>
                  <Button
                    ref={collapse}
                    variant="ghost"
                    size="icon-sm"
                    aria-label={toggleLabel}
                    onClick={toggleBar}
                  >
                    {bar ? <ChevronUp /> : <Minus />}
                  </Button>
                </ComparisonTip>
                <ComparisonTip label="End chat">
                  <Button
                    ref={end}
                    variant="ghost"
                    size="icon-sm"
                    aria-label="End chat"
                    onClick={() => (confirmEnd ? setConfirm(true) : close())}
                  >
                    <X />
                  </Button>
                </ComparisonTip>
              </div>
            </CardHeader>
            {!bar && (
              <>
                <PopupConversation chat={chat} />
                <PopupComposer chat={chat} />
              </>
            )}
          </Card>
        )}
        <AlertDialog open={confirm} onOpenChange={setConfirm}>
          <AlertDialogContent
            size="sm"
            className="reui-reference w-[min(20rem,calc(100vw-2rem))]"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              (end.current ?? launcher.current)?.focus({ preventScroll: true });
            }}
          >
            <AlertDialogHeader>
              <AlertDialogTitle>End this chat?</AlertDialogTitle>
              <AlertDialogDescription>
                Sent messages stay in Chat history until you reload. Ending the chat discards your
                draft and stops any reply in progress.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={close}>End chat</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </TooltipProvider>
  );
}
