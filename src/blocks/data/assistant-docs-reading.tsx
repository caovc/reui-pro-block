import { useState } from "react";
import { BookOpen, Check, ChevronDown, CornerDownRight, Headphones, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { AssistantController } from "./assistant-controller";
import { articles, retryQuestion } from "./assistant-docs-model";
import { ReplyActions, type AssistantReply } from "./assistant-messages";

function ReadingList({ used }: { used: string[] }) {
  return (
    <Collapsible className="group/reading">
      <CollapsibleTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-auto w-full justify-start gap-2 whitespace-normal text-muted-foreground"
          aria-label={"Read " + articles.length + " articles, used " + used.length}
        >
          <BookOpen className="size-3.5" />
          Read {articles.length} articles
          <span aria-hidden className="size-1 rounded-full bg-current opacity-40" />
          <span>Used {used.length}</span>
          <ChevronDown className="size-3.5 shrink-0 group-data-[state=open]/reading:rotate-180" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="mt-1 space-y-1 rounded-xl border p-1.5">
          {articles.map((article) => {
            const read = used.includes(article.id);
            const StatusIcon = read ? Check : Minus;
            return (
              <li key={article.id}>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button
                      variant="ghost"
                      className={cn(
                        "h-auto w-full justify-start gap-2 whitespace-normal px-2 py-1.5 text-start text-xs",
                        !read && "text-muted-foreground",
                      )}
                      aria-label={
                        (read ? "Used. " : "Skipped. ") + article.title + ", " + article.category
                      }
                    >
                      <StatusIcon className="size-3.5 shrink-0" />
                      <span className="grid min-w-0 gap-0.5">
                        <span>{article.title}</span>
                        <span className="text-xs font-normal text-muted-foreground">
                          {article.category}
                        </span>
                      </span>
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="reui-reference max-w-sm">
                    <DialogHeader>
                      <DialogTitle>{article.title}</DialogTitle>
                      <DialogDescription>
                        {article.category} · {read ? "Used in this answer" : "Reviewed and skipped"}
                      </DialogDescription>
                    </DialogHeader>
                    <p className="text-sm leading-relaxed">{article.detail}</p>
                  </DialogContent>
                </Dialog>
              </li>
            );
          })}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}

function SupportDraft({ question }: { question: string }) {
  const [draft, setDraft] = useState(question);
  const [saved, setSaved] = useState("");
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="xs" variant="outline" className="max-w-full gap-1 rounded-full">
          <Headphones />
          Contact Support
        </Button>
      </DialogTrigger>
      <DialogContent className="reui-reference">
        <DialogHeader>
          <DialogTitle>Contact Support</DialogTitle>
          <DialogDescription>
            Prepare a draft on this page. It stays in the demo and is never sent.
          </DialogDescription>
        </DialogHeader>
        <Label htmlFor="docs-support-summary">Question for support</Label>
        <Textarea
          id="docs-support-summary"
          rows={4}
          value={draft}
          onChange={(e) => setDraft(e.currentTarget.value)}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span role="status" className="text-xs text-muted-foreground">
            {saved && saved === draft.trim() ? "Draft saved locally" : ""}
          </span>
          <Button
            disabled={!draft.trim() || draft.trim() === saved}
            onClick={() => setSaved(draft.trim())}
          >
            Save draft
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function Suggestions({ chat, options }: { chat: AssistantController; options?: string[] }) {
  if (!options?.length) return null;
  return (
    <div role="group" aria-label="Related questions" className="grid gap-1">
      {options.map((option) => (
        <Button
          key={option}
          variant="ghost"
          size="sm"
          disabled={!!chat.session.pending}
          className="h-auto w-full min-w-0 items-start justify-start gap-2.5 px-2 py-1.5 text-start text-xs leading-4 font-normal whitespace-normal text-muted-foreground"
          onClick={() => chat.send(option)}
        >
          <CornerDownRight className="size-3.5 shrink-0 text-muted-foreground/60" />
          <span>{option}</span>
        </Button>
      ))}
    </div>
  );
}

export function DocumentationReply({
  item,
  chat,
  reading,
}: {
  item: AssistantReply;
  chat: AssistantController;
  reading: boolean;
}) {
  const { plan, complete, text, last, turn, index } = item;
  const sections = complete && plan.view === "instructions" ? text.split("\n\n") : [text];
  const steps = sections.slice(1, -1);
  return (
    <div className="grid min-w-0 gap-2">
      {reading && complete && <ReadingList used={plan.read ?? []} />}
      <Card className="gap-0 rounded-xl py-0 shadow-none">
        <CardContent className="grid gap-3 px-3 py-2 text-sm leading-relaxed wrap-anywhere">
          <p>{sections[0]}</p>
          {steps.length > 0 && (
            <>
              <ol className="ms-4 grid list-decimal gap-2 marker:text-muted-foreground">
                {steps.map((step) => (
                  <li key={step} className="ps-1.5">
                    {step}
                  </li>
                ))}
              </ol>
              <p className="text-muted-foreground">{sections.at(-1)}</p>
            </>
          )}
        </CardContent>
      </Card>
      {complete && (
        <>
          <ReplyActions chat={chat} turn={turn} className="[&>button[aria-pressed]]:-order-1">
            {turn.vote === "down" && (
              <SupportDraft
                question={chat.session.thread?.turns[index - 1]?.body ?? retryQuestion}
              />
            )}
          </ReplyActions>
          {last && <Suggestions chat={chat} options={plan.followups} />}
        </>
      )}
    </div>
  );
}
