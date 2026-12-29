/** ReUI c-marker-2, c-bubble-2 and c-attachment-1 compositions, MIT.
 * See ../../components/reui/REUI-LICENSE.txt.
 */
import { Calendar, Check, CircleAlert, CornerDownRight, FileText, X } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@/components/ui/attachment";
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Button } from "@/components/ui/button";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import { Marker, MarkerContent, MarkerIcon } from "@/components/ui/marker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { displayedText } from "./assistant-model";
import {
  calendarTrace,
  people,
  planDescription,
  sources,
  startingSchedule,
  times,
} from "./voice-calendar";
import type { VoiceController } from "./voice-controller";
import type { VoiceTurn } from "./voice-model";

type TurnProps = { chat: VoiceController; turn: VoiceTurn };

function CalendarTrace() {
  return (
    <div className="mb-2 flex min-w-0 flex-col gap-1.5">
      <p className="mb-0.5">I checked the day before answering.</p>
      {calendarTrace.map(([label, detail]) => (
        <Marker key={label} className="gap-2 text-foreground">
          <MarkerIcon className="flex items-center text-success">
            <Check className="size-3.5" />
          </MarkerIcon>
          <MarkerContent className="flex min-w-0 items-center gap-1.5">
            <span className="shrink-0">{label}</span>
            <span
              aria-hidden="true"
              className="size-1 shrink-0 rounded-full bg-muted-foreground/40"
            />
            <span className="truncate text-muted-foreground" title={detail}>
              {detail}
            </span>
          </MarkerContent>
        </Marker>
      ))}
    </div>
  );
}

function Roster() {
  return (
    <ItemGroup className="mt-2 gap-2.5">
      {people.map((person) => (
        <Item key={person.name} size="xs" className="flex-nowrap p-0">
          <Avatar className="size-7 border">
            <AvatarFallback className="text-[10px]">{person.initials}</AvatarFallback>
          </Avatar>
          <ItemContent className="gap-0">
            <ItemTitle>{person.name}</ItemTitle>
            <ItemDescription className="text-sm">{person.detail}</ItemDescription>
          </ItemContent>
          <Badge
            variant={
              person.status === "Free"
                ? "success-outline"
                : person.status === "Maybe"
                  ? "warning-outline"
                  : "outline"
            }
          >
            <span className="size-1.5 rounded-full bg-current" />
            {person.status}
          </Badge>
        </Item>
      ))}
    </ItemGroup>
  );
}

function MoveProposal({ chat, turn }: TurnProps) {
  const { reply } = turn;
  if (reply?.kind !== "plan") return null;
  const approved = reply.decision === "approved";
  const lunch = reply.plan === "lunch";
  const updates = planDescription(reply.plan, startingSchedule, approved);
  return (
    <>
      <Bubble variant="outline" className="max-w-full">
        <BubbleContent className="flex flex-col gap-2">
          <p>{reply.body}</p>
          <ul className="flex flex-col gap-2">
            {updates.map(({ meeting, detail }) => (
              <li className="flex items-center gap-2 leading-5" key={meeting.id}>
                {approved ? (
                  <Check className="size-3.5 shrink-0 text-success" />
                ) : (
                  <Calendar className="size-3.5 shrink-0" />
                )}
                <span>
                  <Button
                    variant="link"
                    className="inline h-auto rounded-sm p-0 align-baseline leading-5 whitespace-normal text-foreground underline"
                    aria-label={"Ask about " + meeting.title}
                    disabled={chat.capturing}
                    onClick={() =>
                      chat.draft.prepare("Tell me about " + meeting.title + ".", [meeting.id])
                    }
                  >
                    {meeting.title}
                  </Button>{" "}
                  {detail}
                </span>
              </li>
            ))}
          </ul>
          {lunch && reply.decision !== "declined" && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <AvatarGroup className="-space-x-1">
                {people
                  .filter((person) => person.initials !== "OH")
                  .map((person) => (
                    <Avatar key={person.initials} title={person.name} className="size-5 border">
                      <AvatarFallback className="text-[9px]">{person.initials}</AvatarFallback>
                    </Avatar>
                  ))}
              </AvatarGroup>
              {approved ? "Demo calendar updated" : "Guests affected"}
            </div>
          )}
          {!reply.decision && (
            <p>
              {lunch
                ? "Should I update the demo calendar?"
                : "Move the draft to the end of the day?"}
            </p>
          )}
        </BubbleContent>
      </Bubble>
      {reply.decision ? (
        <Badge variant={approved ? "success-light" : "secondary"}>
          {approved ? <Check /> : <X />}
          {approved ? "Approved" : "Not now"}
        </Badge>
      ) : (
        <div className="flex flex-col gap-1.5">
          <div className="flex gap-2">
            <Button
              className="min-w-0 flex-1 gap-1 px-2 text-xs sm:gap-2 sm:text-sm"
              variant="outline"
              onClick={() => chat.resolve(turn.id, "declined")}
            >
              <X />
              Not Now
            </Button>
            <Button
              className="min-w-0 flex-1 gap-1 px-2 text-xs sm:gap-2 sm:text-sm"
              disabled={chat.mode === "Ask"}
              onClick={() => chat.resolve(turn.id, "approved")}
            >
              <Check />
              Approve
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {chat.mode === "Ask"
              ? "Switch to Act to approve changes."
              : "Need another option? Just ask."}
          </p>
        </div>
      )}
    </>
  );
}

function Citations() {
  return (
    <AttachmentGroup
      role="group"
      aria-label="Sources"
      className="flex-wrap gap-1.5 overflow-visible py-0"
    >
      {sources.map((source) => (
        <Attachment key={source.name} size="xs" className="max-w-full">
          <AttachmentMedia>
            <FileText />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>{source.name}</AttachmentTitle>
            <AttachmentDescription>{source.detail}</AttachmentDescription>
          </AttachmentContent>
          <Popover>
            <PopoverTrigger asChild>
              <AttachmentTrigger aria-label={"Open " + source.name} />
            </PopoverTrigger>
            <PopoverContent aria-label={source.name} className="w-[min(17rem,calc(100vw-1.5rem))]">
              <strong>{source.name}</strong>
              <p className="text-muted-foreground">{source.excerpt}</p>
            </PopoverContent>
          </Popover>
        </Attachment>
      ))}
    </AttachmentGroup>
  );
}

export function FollowUps({ chat }: Pick<TurnProps, "chat">) {
  return (
    <div className="flex flex-col items-start gap-1">
      {["Who owns the open thread", "Send this to the team"].map((prompt) => (
        <Button
          key={prompt}
          variant="ghost"
          size="xs"
          disabled={chat.capturing || chat.busy}
          className="h-auto min-h-6 max-w-full justify-start py-1 text-start font-normal whitespace-normal text-muted-foreground"
          onClick={() => chat.submit(prompt)}
        >
          <CornerDownRight aria-hidden="true" />
          {prompt}
        </Button>
      ))}
    </div>
  );
}

export function VoiceAnswer({ chat, turn }: TurnProps) {
  const reply = turn.status === "complete" ? turn.reply : undefined;
  if (reply?.kind === "plan") return <MoveProposal chat={chat} turn={turn} />;
  if (reply?.kind === "callout")
    return (
      <Alert>
        <CircleAlert />
        <AlertTitle>Open question</AlertTitle>
        <AlertDescription>{reply.body}</AlertDescription>
        <Button
          variant="outline"
          size="sm"
          className="col-start-2 mt-2 w-fit"
          disabled={chat.capturing}
          onClick={() => chat.draft.prepare("Draft a volunteer request.")}
        >
          Draft a note
        </Button>
      </Alert>
    );
  return (
    <>
      <Bubble variant="outline" className="max-w-full">
        <BubbleContent className="whitespace-pre-wrap [overflow-wrap:anywhere]">
          {reply?.kind === "trace" && <CalendarTrace />}
          {displayedText(turn)}
          {turn.status === "stopped" && (
            <span className="ms-1 text-muted-foreground">Response stopped</span>
          )}
          {reply?.kind === "roster" && <Roster />}
          {reply?.kind === "numbers" && (
            <dl className="mt-2 space-y-1">
              {reply.rows.map(([name, value]) => (
                <div key={name} className="flex justify-between gap-4">
                  <dt>{name}</dt>
                  <dd className="font-medium tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {reply?.kind === "slots" && (
            <div className="mt-2 flex flex-col gap-1.5">
              {times.map((time) => (
                <Button
                  key={time}
                  size="sm"
                  disabled={Boolean(reply.selected)}
                  variant={time === reply.selected ? "default" : "outline"}
                  className={cn("justify-start", time === reply.selected && "disabled:opacity-100")}
                  onClick={() => chat.choose(turn.id, time)}
                >
                  {time === reply.selected ? <Check /> : <Calendar />}
                  {time}
                </Button>
              ))}
            </div>
          )}
        </BubbleContent>
      </Bubble>
      {reply?.kind === "recap" && chat.showSources && <Citations />}
    </>
  );
}
