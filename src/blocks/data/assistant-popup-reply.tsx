/** Free ReUI c-table-1, c-code-block-1 and c-message-scroller-2 via AssistantMessages.
 * MIT, Keenthemes. See ../../components/reui/REUI-LICENSE.txt.
 */
import { ChevronRight, CornerDownRight, Info } from "lucide-react";
import { Alert, AlertDescription } from "@/components/reui/alert";
import { CodeBlock, CodeBlockCopyButton } from "@/components/reui/code-block/code-block";
import { Badge } from "@/components/reui/badge";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableHeader,
  TableCaption,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import type { AssistantController } from "./assistant-controller";
import { AssistantMessages, ReplyActions, type AssistantReply } from "./assistant-messages";
import { PromptContext } from "./assistant-popup-context";
import {
  copiedAnswer,
  failures,
  incidentNotes,
  regionalLatency,
  releaseChanges,
  pageSources,
  sampleQuery,
  starters,
} from "./assistant-popup-model";

function AskList({
  questions,
  label,
  chat,
}: {
  questions: string[];
  label: string;
  chat: AssistantController;
}) {
  const next = label === "Ask Next";
  const Icon = next ? CornerDownRight : ChevronRight;
  return (
    <div role="group" aria-label={label} className="w-full min-w-0">
      {!next && <p className="mb-1 text-xs font-medium text-muted-foreground">{label}</p>}
      {questions.map((question) => (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          key={question}
          className="h-auto min-h-7 w-full justify-start gap-2 py-1 text-start text-[13px] font-normal whitespace-normal text-muted-foreground"
          onClick={() => chat.send(question)}
        >
          <Icon className="size-3.5" />
          {question}
        </Button>
      ))}
    </div>
  );
}

function Welcome({ chat }: { chat: AssistantController }) {
  return (
    <Empty className="flex-none items-start justify-start gap-5 p-0 text-start text-wrap">
      <EmptyHeader className="items-start gap-1">
        <EmptyTitle>Hi Maya</EmptyTitle>
        <EmptyDescription>I read API Health and anything you attach.</EmptyDescription>
      </EmptyHeader>
      <AskList questions={starters} label="Try Asking" chat={chat} />
    </Empty>
  );
}

function ExtraDetail({ view }: { view: string | undefined }) {
  if (view === "table")
    return (
      <div className="rounded-lg border">
        <Table aria-label="Failed requests this week" className="text-xs tabular-nums">
          <TableHeader>
            <TableRow>
              <TableHead className="px-2">Endpoint</TableHead>
              <TableHead className="px-2 text-end">Failed</TableHead>
              <TableHead className="px-2 text-end">Rate</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {failures.map(({ path, errors, total }) => (
              <TableRow key={path}>
                <TableCell className="px-2 font-mono">{path}</TableCell>
                <TableCell className="px-2 text-end">{errors}</TableCell>
                <TableCell className="px-2 text-end">
                  {((errors / total) * 100).toFixed(1)}%
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    );
  if (view === "query")
    return (
      <CodeBlock code={sampleQuery} language="sql" wrap className="max-w-full text-xs">
        <CodeBlockCopyButton />
      </CodeBlock>
    );
  if (view === "release")
    return (
      <ul className="ms-5 list-disc">
        {releaseChanges.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    );
  if (view === "incident")
    return (
      <>
        <Table className="text-xs tabular-nums [&_td]:px-1 [&_th]:px-1 min-[360px]:[&_td]:px-2 min-[360px]:[&_th]:px-2">
          <TableCaption className="sr-only">p95 latency by region, 13:50 and 14:10</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Region</TableHead>
              <TableHead className="text-end">13:50</TableHead>
              <TableHead className="text-end">14:10</TableHead>
              <TableHead>Index</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {regionalLatency.map(({ region, before, after, index }) => (
              <TableRow key={region}>
                <TableCell>{region}</TableCell>
                <TableCell className="text-end">{before} ms</TableCell>
                <TableCell className="text-end">{after} ms</TableCell>
                <TableCell>
                  <Badge variant={index === "Built" ? "success-light" : "warning-light"}>
                    {index}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <ul className="ms-4 list-disc space-y-2 marker:text-muted-foreground">
          <li>
            The <code className="text-xs">audit_workspace_time</code> index is available in us-east
            only.
          </li>
          <li>
            An export on eu-west scans roughly <strong>2.4 million rows</strong>.
          </li>
        </ul>
        <p className="text-muted-foreground">{incidentNotes[2]}</p>
      </>
    );
  return null;
}

function Answer({ chat, item }: { chat: AssistantController; item: AssistantReply }) {
  const { text, turn, complete, plan, last } = item;
  const read = plan.read ?? [];
  const labels = pageSources
    .filter((source) => read.includes(source.id))
    .map((source) => source.label);
  return (
    <>
      <PromptContext read={read} />
      {turn.status === "pending" && (
        <p role="status" className="flex items-center gap-2 text-muted-foreground">
          <Spinner aria-hidden="true" className="motion-reduce:animate-none" />
          {labels.length ? "Reading " + labels.join(", ") : "Checking context"}
        </p>
      )}
      {text && (
        <div className="min-w-0 space-y-3 leading-relaxed wrap-anywhere">
          <Bubble variant="outline" className="mt-3 w-full max-w-full">
            <BubbleContent className="w-full min-w-0 space-y-3 px-3 py-2">
              {complete && plan.view === "missing" ? (
                <Alert variant="info">
                  <Info />
                  <AlertDescription>{text}</AlertDescription>
                </Alert>
              ) : (
                <p className="whitespace-pre-wrap">{text}</p>
              )}
              {complete && <ExtraDetail view={plan.view} />}
            </BubbleContent>
          </Bubble>
          {complete && (
            <>
              {last && (
                <span className="sr-only" role="status">
                  Reply ready
                </span>
              )}
              <ReplyActions chat={chat} turn={turn} variant="popup" copyText={copiedAnswer(plan)} />
              {last && plan.followups?.length ? (
                <AskList questions={plan.followups} label="Ask Next" chat={chat} />
              ) : null}
            </>
          )}
        </div>
      )}
    </>
  );
}

export function PopupConversation({ chat }: { chat: AssistantController }) {
  return (
    <AssistantMessages
      chat={chat}
      className="gap-2.5 pt-6 pb-2"
      primary
      empty={<Welcome chat={chat} />}
      answer={(item) => <Answer chat={chat} item={item} />}
    />
  );
}
