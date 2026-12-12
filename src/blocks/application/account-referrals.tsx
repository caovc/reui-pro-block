import { Fragment, useId, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Check,
  CircleDollarSign,
  Copy,
  Download,
  Info,
  Link as LinkIcon,
  Rocket,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Badge, type BadgeProps } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemSeparator,
  ItemTitle,
} from "@/components/ui/item";
import { Progress } from "@/components/ui/template-progress";
import { Separator } from "@/components/ui/separator";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { downloadCsv } from "../data/data-utils";
import "../reference.css";

// The free c-input-group-10 and c-progress-2 compositions provide the copy field and native tracks.
const program = {
  inviteUrl: "https://bricklane.example/r/partner-rewards",
  offerPercent: 15,
  qualifiedTeams: 14,
  teamGoal: 20,
  credits: 620,
  creditGoal: 1000,
  points: 290,
};

const shareNote = `Join Bricklane with my private invite for the ${program.offerPercent}% first-quarter offer. ${program.inviteUrl}`;

const metrics = [
  {
    label: "Offer",
    description: "First paid quarter",
    value: `${program.offerPercent}%`,
    percent: 100,
    info: "The full offer is available to each new workspace for its first paid quarter.",
    icon: Sparkles,
    color: "[&_[data-slot=progress-indicator]]:bg-success",
  },
  {
    label: "Qualified Teams",
    description: "This cycle",
    value: program.qualifiedTeams,
    percent: Math.round((program.qualifiedTeams / program.teamGoal) * 100),
    info: `${program.qualifiedTeams} of this cycle’s ${program.teamGoal} teams have activated and cleared their first invoice.`,
    icon: Users,
    color: "[&_[data-slot=progress-indicator]]:bg-info",
  },
  {
    label: "Credits Applied",
    description: "Ready for billing",
    value: `$${program.credits}`,
    percent: Math.round((program.credits / program.creditGoal) * 100),
    info: `$${program.credits} of the $${program.creditGoal.toLocaleString("en-US")} cycle target is ready to apply to billing.`,
    icon: CircleDollarSign,
    color: "[&_[data-slot=progress-indicator]]:bg-warning",
  },
] as const;

const qualifications = [
  {
    title: "14 active days",
    detail: "New workspaces qualify after two weeks of active usage.",
    icon: Calendar,
  },
  {
    title: "First invoice cleared",
    detail: "Credits and points unlock when the first paid invoice lands.",
    icon: CircleDollarSign,
  },
];

const tiers = [
  {
    title: "Workspace Credit",
    detail: "Apply billing credit to the next paid workspace cycle.",
    reward: "Put your reward toward your next workspace invoice.",
    points: 100,
    icon: CircleDollarSign,
  },
  {
    title: "Advisory Sprint",
    detail: "Book a rollout review for onboarding and activation.",
    reward: "Unlock a rollout review with planning and one focused strategy call.",
    points: 500,
    icon: Sparkles,
  },
  {
    title: "Migration Concierge",
    detail: "Unlock hands-on setup support for the next referred team.",
    reward: "Get hands-on support bringing the next referred team into its workspace.",
    points: 1000,
    icon: Rocket,
  },
] as const;

const activity = [
  {
    name: "Northwind Labs",
    initials: "SC",
    team: "18 seats active",
    qualification: "Qualified",
    updated: "4 days ago",
    status: "Qualified",
  },
  {
    name: "Relay Grid",
    initials: "AJ",
    team: "6 seats live",
    qualification: "Invoice pending",
    updated: "Today",
    status: "Pending",
  },
  {
    name: "Studio Harbor",
    initials: "DK",
    team: "Enterprise review",
    qualification: "Security review",
    updated: "Open",
    status: "In Review",
  },
] as const;

const activityVariants = {
  Qualified: "success-light",
  Pending: "warning-light",
  "In Review": "info-light",
} satisfies Record<(typeof activity)[number]["status"], BadgeProps["variant"]>;

function SectionHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <h2 className="text-base leading-6 font-semibold">{title}</h2>
      <p className="text-sm leading-5 text-muted-foreground">{description}</p>
    </div>
  );
}

function InfoTip({ label, text }: { label: string; text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={label}
          className="shrink-0 text-muted-foreground"
        >
          <Info className="size-3" />
        </Button>
      </TooltipTrigger>
      <TooltipContent sideOffset={4} className="reui-reference">
        {text}
      </TooltipContent>
    </Tooltip>
  );
}

function ProgressLine({
  label,
  value,
  className,
}: {
  label: string;
  value: number;
  className: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Progress
        aria-label={label}
        value={value}
        className={cn(
          "min-w-0 flex-1 [&_[data-slot=progress-track]]:h-1.5 [&_[data-slot=progress-track]]:bg-muted/80",
          className,
        )}
      />
      <span
        className="shrink-0 text-xs leading-4 text-muted-foreground tabular-nums"
        aria-hidden="true"
      >
        {value}%
      </span>
    </div>
  );
}

function Metrics() {
  return (
    <Card
      role="group"
      aria-label="Referral overview"
      className="grid gap-0 divide-y py-0 sm:grid-cols-3 sm:divide-x sm:divide-y-0"
    >
      {metrics.map(({ label, description, value, icon: Icon, percent, info, color }) => (
        <div key={label} className="relative min-w-0 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3 pr-4">
            <IconTile
              variant="elevated"
              size="sm"
              className="[--icon-tile-size:2.25rem]"
              aria-hidden="true"
            >
              <Icon />
            </IconTile>
            <div className="min-w-0 text-sm leading-5">
              <p className="font-medium">{label}</p>
              <p className="text-muted-foreground">{description}</p>
            </div>
          </div>
          <div className="absolute top-3 right-4">
            <InfoTip label={`About ${label.toLowerCase()}`} text={info} />
          </div>
          <p className="my-2 text-2xl leading-7 font-semibold tabular-nums">{value}</p>
          <ProgressLine label={`${label} progress`} value={percent} className={color} />
        </div>
      ))}
    </Card>
  );
}

function ProgramTerms() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" size="sm" variant="outline">
          <ShieldCheck />
          Terms
        </Button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="reui-reference max-h-[85dvh] overflow-y-auto sm:max-w-md"
      >
        <DialogHeader>
          <DialogTitle>Partner rewards terms</DialogTitle>
          <DialogDescription>
            Eligibility and billing for the April partner cycle.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 text-sm leading-5">
          <div>
            <h3 className="mb-1 font-medium">New workspaces</h3>
            <p className="text-muted-foreground">
              A team joins through your private link and completes 14 active days. Credits and
              points post after its first paid invoice clears.
            </p>
          </div>
          <div>
            <h3 className="mb-1 font-medium">First-quarter offer</h3>
            <p className="text-muted-foreground">
              The {program.offerPercent}% offer applies to the referred workspace’s first paid
              quarter. Workspace Credit goes toward your next paid billing cycle.
            </p>
          </div>
          <div>
            <h3 className="mb-1 font-medium">Reward points</h3>
            <p className="text-muted-foreground">
              Qualified referrals build toward the points required for each reward. Pending invoices
              and workspaces still in review earn points once they qualify.
            </p>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type CopyTarget = "link" | "note";
type CopyState = { target: CopyTarget; outcome: "pending" | "copied" | "failed" };

function ShareCard() {
  const id = useId();
  const [copy, setCopy] = useState<CopyState | null>(null);
  async function copyText(target: CopyTarget) {
    setCopy({ target, outcome: "pending" });
    try {
      await navigator.clipboard.writeText(target === "link" ? program.inviteUrl : shareNote);
      setCopy({ target, outcome: "copied" });
    } catch {
      setCopy({ target, outcome: "failed" });
    }
  }
  const name = copy?.target === "note" ? "Share note" : "Referral link";
  let message = "";
  if (copy?.outcome === "copied") message = `${name} copied.`;
  if (copy?.outcome === "failed")
    message = `Couldn’t copy the ${name.toLowerCase()}. Select the ${copy.target} to copy it manually.`;
  const pending = copy?.outcome === "pending";
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="flex flex-row items-start justify-between gap-3 px-5 py-4 sm:px-6">
        <div className="min-w-0 space-y-0.5">
          <CardTitle className="leading-5">Personal Link</CardTitle>
          <CardDescription className="leading-5">
            One private invite for every channel.
          </CardDescription>
        </div>
        <Badge variant="outline">April Cycle</Badge>
      </CardHeader>
      <Separator />
      <CardContent className="px-5 py-4 sm:px-6">
        <Field>
          <FieldLabel htmlFor={`${id}-url`} className="sr-only">
            Personal link
          </FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <LinkIcon aria-hidden="true" />
            </InputGroupAddon>
            <InputGroupInput
              id={`${id}-url`}
              value={program.inviteUrl}
              title={program.inviteUrl}
              className="truncate focus:text-clip"
              readOnly
              onFocus={(event) => event.currentTarget.select()}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="button"
                aria-label="Copy referral link"
                disabled={pending}
                onClick={() => void copyText("link")}
              >
                {copy?.target === "link" && copy.outcome === "copied" ? <Check /> : <Copy />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </Field>
      </CardContent>
      <Separator />
      <ItemGroup className="gap-0" aria-label="Qualification rules">
        {qualifications.map(({ title, detail, icon: Icon }, index) => (
          <Fragment key={title}>
            {index > 0 && <ItemSeparator className="my-0" decorative />}
            <Item
              role="listitem"
              className="flex-nowrap gap-3.5 rounded-none border-0 px-5 py-4 sm:px-6"
            >
              <IconTile variant="elevated" aria-hidden="true">
                <Icon className="size-4" />
              </IconTile>
              <ItemContent className="min-w-0">
                <ItemTitle className="line-clamp-none leading-5">{title}</ItemTitle>
                <ItemDescription className="line-clamp-none leading-5">{detail}</ItemDescription>
              </ItemContent>
            </Item>
          </Fragment>
        ))}
      </ItemGroup>
      <CardFooter className="flex-col items-stretch gap-3 px-5 py-3.5 sm:px-6">
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 text-sm leading-5 text-muted-foreground">
            {!message && <p>Use this link for partner emails, community posts, and handoffs.</p>}
            <p role="status" className={message ? undefined : "sr-only"}>
              {message}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ProgramTerms />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => void copyText("note")}
            >
              {copy?.target === "note" && copy.outcome === "copied" ? <Check /> : <Copy />}Copy Note
            </Button>
          </div>
        </div>
        {copy?.outcome === "failed" && copy.target === "note" && (
          <Field>
            <FieldLabel htmlFor={`${id}-note`}>Share note</FieldLabel>
            <InputGroup>
              <InputGroupTextarea
                id={`${id}-note`}
                value={shareNote}
                rows={3}
                readOnly
                onFocus={(event) => event.currentTarget.select()}
              />
            </InputGroup>
          </Field>
        )}
      </CardFooter>
    </Card>
  );
}

function RewardProgress() {
  const next = tiers.find((tier) => tier.points > program.points);
  const percent = next ? Math.round((program.points / next.points) * 100) : 100;
  return (
    <section className="flex flex-col gap-3">
      <SectionHeading title="Reward Progress" description="Track points and the next unlock." />
      <Card className="gap-0 py-0">
        <CardHeader className="flex flex-row items-center justify-between gap-3 px-5 py-4 sm:px-6">
          <div className="space-y-0.5">
            <CardTitle className="leading-5">Next Unlock</CardTitle>
            <CardDescription className="leading-5">
              {next?.title ?? "All rewards unlocked"}
            </CardDescription>
          </div>
          <Badge variant="warning-light">{percent}% ready</Badge>
        </CardHeader>
        <Separator />
        <CardContent className="flex flex-col gap-2 px-5 py-4 sm:px-6">
          <p className="text-sm leading-5 text-muted-foreground">
            {next?.reward ?? "You’ve reached every reward in this cycle."}
          </p>
          <ProgressLine
            label="Next unlock progress"
            value={percent}
            className="min-h-2 [&_[data-slot=progress-track]]:min-h-2 [&_[data-slot=progress-indicator]]:bg-warning"
          />
        </CardContent>
      </Card>
      <Card className="gap-0 py-0">
        <ItemGroup aria-label="Reward tiers" className="gap-0">
          {tiers.map(({ title, icon: Icon, detail, points }, index) => {
            const unlocked = program.points >= points;
            const isNext = next?.title === title;
            return (
              <Fragment key={title}>
                {index > 0 && <ItemSeparator className="my-0" decorative />}
                <Item
                  role="listitem"
                  className="flex-nowrap gap-3.5 rounded-none border-0 px-5 py-4 sm:px-6"
                >
                  <IconTile variant="elevated" aria-hidden="true">
                    <Icon className="size-4" />
                  </IconTile>
                  <ItemContent className="min-w-0">
                    <ItemTitle className="line-clamp-none leading-5">{title}</ItemTitle>
                    <ItemDescription className="line-clamp-none leading-5">
                      {detail}
                    </ItemDescription>
                  </ItemContent>
                  <Badge variant={unlocked ? "success-light" : isNext ? "info-light" : "outline"}>
                    {unlocked ? "Unlocked" : isNext ? "Next" : "Locked"}
                  </Badge>
                </Item>
              </Fragment>
            );
          })}
        </ItemGroup>
        <CardFooter className="gap-2 px-5 py-3 sm:px-6">
          <p className="text-sm leading-5 text-muted-foreground">
            Points post after activation and the first paid invoice.
          </p>
          <InfoTip
            label="About reward points"
            text={
              next
                ? `${program.points} of ${next.points} points earned toward ${next.title}.`
                : "All reward tiers are unlocked."
            }
          />
        </CardFooter>
      </Card>
    </section>
  );
}

function RecentReferrals() {
  function exportActivity() {
    downloadCsv(
      "Referral Activity",
      activity.map((record) => ({
        Workspace: record.name,
        Team: record.team,
        Qualification: record.qualification,
        Updated: record.updated,
        Status: record.status,
      })),
    );
  }
  return (
    <section className="flex flex-col gap-3">
      <SectionHeading
        title="Recent Referrals"
        description="Qualified, pending, and under review."
      />
      <Card className="gap-0 py-0">
        <ItemGroup aria-label="Recent referrals" className="gap-0 has-data-[size=sm]:gap-0">
          {activity.map((record, index) => (
            <Fragment key={record.name}>
              {index > 0 && <ItemSeparator className="my-0" decorative />}
              <Item
                role="listitem"
                className="flex-col items-start gap-4 rounded-none border-0 px-5 py-4 sm:flex-row sm:justify-between sm:px-6"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <Avatar size="sm" aria-hidden="true">
                    <AvatarFallback>{record.initials}</AvatarFallback>
                  </Avatar>
                  <ItemContent className="min-w-0">
                    <ItemTitle className="line-clamp-none leading-5">{record.name}</ItemTitle>
                    <ItemDescription className="flex flex-wrap items-center gap-x-1.5 gap-y-1 leading-5">
                      <span>{record.team}</span>
                      <span
                        aria-hidden="true"
                        className="size-1 rounded-full bg-muted-foreground/45"
                      />
                      <span>{record.qualification}</span>
                      <span
                        aria-hidden="true"
                        className="size-1 rounded-full bg-muted-foreground/45"
                      />
                      <span>{record.updated}</span>
                    </ItemDescription>
                  </ItemContent>
                </div>
                <Badge variant={activityVariants[record.status]}>{record.status}</Badge>
              </Item>
            </Fragment>
          ))}
        </ItemGroup>
        <CardFooter className="flex-col items-start gap-3 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-sm leading-5 text-muted-foreground">
            Export a clean referral snapshot for finance or growth.
          </p>
          <Button type="button" size="sm" variant="outline" onClick={exportActivity}>
            <Download />
            Export Activity
          </Button>
        </CardFooter>
      </Card>
    </section>
  );
}

export default function AccountReferrals({ onBackToProfile }: { onBackToProfile: () => void }) {
  const titleId = useId();
  return (
    <TooltipProvider>
      <section
        aria-labelledby={titleId}
        className="reui-reference mx-auto box-content flex max-w-3xl flex-col gap-8 p-4 text-foreground md:p-12"
      >
        <header className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 id={titleId} className="text-xl leading-7 font-semibold">
                Partner Rewards
              </h1>
              <Badge variant="success-light">Active Program</Badge>
            </div>
            <p className="text-sm leading-5 text-muted-foreground">
              Share one private invite and track the credits your referrals unlock.
            </p>
          </div>
          <Button type="button" variant="outline" onClick={onBackToProfile}>
            <ArrowLeft />
            Back to Profile
          </Button>
        </header>
        <section className="flex flex-col gap-3">
          <SectionHeading
            title="Referral Link"
            description="Share one invite and keep the offer clear."
          />
          <Metrics />
          <ShareCard />
        </section>
        <RewardProgress />
        <RecentReferrals />
      </section>
    </TooltipProvider>
  );
}
