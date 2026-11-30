import { useId, useState } from "react";
import { ArrowUp, Check, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { Message, MessageContent, MessageHeader } from "@/components/ui/message";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { type FleetData, type RunFleetCommand } from "./robot-fleet-state";
import { type RobotHref } from "./robot-fleet-ui";
import { type FleetConversationEntry } from "./robot-fleet-assistant-model";
import "./robot-fleet-assistant.css";

export function RobotFleetAssistant({
  data,
  path,
  entries,
  onSend,
  onApprove,
  onClear,
  run,
  canUndo,
  href,
}: {
  data: FleetData;
  path: string;
  entries: FleetConversationEntry[];
  onSend: (text: string) => void;
  onApprove: (id: number) => void;
  onClear: () => void;
  run: RunFleetCommand;
  canUndo: boolean;
  href: RobotHref;
}) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const section = path.split("/")[1] || "dashboard";
  const suggestions = [
    "Summarize the fleet",
    "Which robots have low battery?",
    "Review open alerts",
  ];
  function send(text = draft) {
    if (!text.trim()) return;
    onSend(text.trim());
    setDraft("");
  }
  return (
    <section className="robot-fleet-assistant">
      <header>
        <div>
          <Sparkles />
          <h2>Beacon</h2>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Clear this conversation"
          disabled={!entries.length}
          onClick={onClear}
        >
          <RotateCcw />
        </Button>
      </header>
      <p className="robot-fleet-assistant-context">
        Fleet facts · {section.replaceAll("-", " ")}
        <span>Local demo</span>
      </p>
      <MessageScrollerProvider>
        <MessageScroller>
          <MessageScrollerViewport>
            <MessageScrollerContent>
              {entries.length ? (
                entries.map((entry, index) => (
                  <MessageScrollerItem key={entry.id} scrollAnchor={index === entries.length - 1}>
                    <Message align={entry.author === "user" ? "end" : "start"}>
                      <MessageContent>
                        <MessageHeader>
                          {entry.author === "assistant" ? "Beacon" : "You"}
                        </MessageHeader>
                        <Bubble variant={entry.author === "user" ? "muted" : "ghost"}>
                          <BubbleContent>{entry.text}</BubbleContent>
                        </Bubble>
                        {entry.proposal && (
                          <div className="robot-fleet-proposal">
                            <strong>{entry.proposal.title}</strong>
                            <p>Updates this robot and its active runs together.</p>
                            <Button
                              size="sm"
                              disabled={entry.approved}
                              onClick={() => onApprove(entry.id)}
                            >
                              {entry.approved ? (
                                <>
                                  <Check />
                                  Applied
                                </>
                              ) : (
                                "Approve command"
                              )}
                            </Button>
                          </div>
                        )}
                      </MessageContent>
                    </Message>
                  </MessageScrollerItem>
                ))
              ) : (
                <MessageScrollerItem>
                  <div className="robot-fleet-assistant-welcome">
                    <Sparkles />
                    <h3>A clear view of your fleet.</h3>
                    <p>
                      I can summarize the shared fleet book and prepare robot commands for your
                      approval.
                    </p>
                    <div>
                      {suggestions.map((text) => (
                        <Button variant="outline" key={text} onClick={() => send(text)}>
                          {text}
                        </Button>
                      ))}
                    </div>
                  </div>
                </MessageScrollerItem>
              )}
            </MessageScrollerContent>
          </MessageScrollerViewport>
        </MessageScroller>
      </MessageScrollerProvider>
      <nav className="robot-fleet-assistant-shortcuts" aria-label="Assistant shortcuts">
        <a href={href("/alerts")}>
          {data.book.issues.filter((issue) => issue.status === "open").length} open alerts
        </a>
        <Button variant="ghost" size="sm" disabled={!canUndo} onClick={() => run({ type: "undo" })}>
          Undo last action
        </Button>
      </nav>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <label htmlFor={id} className="sr-only">
          Ask Beacon about the fleet
        </label>
        <InputGroup>
          <InputGroupTextarea
            id={id}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Ask about your fleet…"
            rows={2}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                send();
              }
            }}
          />
          <InputGroupAddon align="block-end">
            <span>Fleet book · no external AI</span>
            <InputGroupButton
              type="submit"
              size="icon-sm"
              aria-label="Send message"
              disabled={!draft.trim()}
            >
              <ArrowUp />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </form>
    </section>
  );
}
