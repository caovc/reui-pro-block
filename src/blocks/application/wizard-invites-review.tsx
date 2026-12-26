import { Check, CircleAlert } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { BatchReview, Invitation } from "./wizard-invites-model";

type ReviewProps = { draft: Invitation; review: BatchReview };

function RoleMix({ review, title }: { review: BatchReview; title: string }) {
  return (
    <div className="space-y-3">
      <h3 className="font-medium">{title}</h3>
      <dl className="space-y-2.5">
        {review.mix.map(({ name, summary, badge, count }) => (
          <div key={name} className="flex items-center justify-between gap-2">
            <dt className="flex flex-wrap items-center gap-2">
              {name}
              <Badge variant={badge}>{summary}</Badge>
            </dt>
            <dd className="font-medium tabular-nums">{count}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function DeliveryDetails({ draft, recipients }: { draft: Invitation; recipients?: string }) {
  const details = [
    recipients ? ["Recipients", recipients] : ["Sends", "Today"],
    ["Expires", draft.expires],
    ["Sender", draft.sender.trim() || "Missing"],
  ];
  return (
    <dl className="space-y-3.5">
      {details.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-3">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 text-right font-medium wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const sidebar = "min-w-0 space-y-5 border-t pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6";

export function InviteSummary({ draft, review }: ReviewProps) {
  return (
    <aside className={sidebar}>
      <div className="space-y-1">
        <h3 className="font-semibold">Delivery Summary</h3>
        <p className="text-muted-foreground">Used for every invitation in this batch.</p>
      </div>
      <DeliveryDetails draft={draft} recipients={review.ready + "/" + review.members.length} />
      <Separator />
      <RoleMix review={review} title="Role Mix" />
    </aside>
  );
}

function Readiness({ draft, review }: ReviewProps) {
  const checks = [
    {
      passed: review.validAddresses,
      title: "Emails Verified",
      detail: review.validAddresses
        ? "All addresses are valid and unique."
        : "Check for missing or duplicate emails.",
    },
    {
      passed: review.assigned,
      title: "Access Assigned",
      detail: review.assigned
        ? "Every teammate has a starting role."
        : "Assign a role to each member.",
    },
    {
      passed: review.delivery,
      title: "Summary Attached",
      detail: review.delivery
        ? "Invitees receive role and workspace details."
        : "Complete the delivery settings.",
    },
  ];
  return (
    <aside className={sidebar}>
      <div className="space-y-1">
        <h3 className="font-semibold">Send Readiness</h3>
        <p className="text-muted-foreground">Review this local batch before queuing.</p>
      </div>
      <div className="space-y-2.5">
        {checks.map(({ passed, title, detail }) => (
          <Item key={title} className="items-start gap-2 border-0 p-0">
            <ItemMedia className="mt-0.5">
              {passed ? (
                <Check className="size-4 text-success" />
              ) : (
                <CircleAlert className="size-4 text-destructive" />
              )}
            </ItemMedia>
            <ItemContent className="min-w-0 gap-0.5">
              <ItemTitle>{title}</ItemTitle>
              <ItemDescription className="line-clamp-none text-xs">{detail}</ItemDescription>
            </ItemContent>
          </Item>
        ))}
      </div>
      <Separator />
      <RoleMix review={review} title="Access Mix" />
      <Separator />
      <h3 className="font-semibold">Delivery Details</h3>
      <DeliveryDetails draft={draft} />
      {draft.note.trim() && (
        <div className="space-y-1">
          <h3 className="font-medium">Invite Note</h3>
          <p className="whitespace-pre-wrap text-muted-foreground wrap-anywhere">
            {draft.note.trim()}
          </p>
        </div>
      )}
    </aside>
  );
}

function Portrait({ initials }: { initials: string }) {
  return (
    <Avatar size="sm" aria-hidden>
      <AvatarFallback>{initials}</AvatarFallback>
    </Avatar>
  );
}

function Overview({ draft, review }: ReviewProps) {
  const access = review.mix
    .filter(({ count }) => count)
    .map(({ name, count }) => count + " " + name)
    .join(", ");
  const rows = [
    ["Recipients", review.members.length + " invited", review.ready + " ready"],
    ["Access Mix", access || "No roles", "Starting roles"],
    ["Delivery", "Today", draft.sender.trim() || "Missing sender"],
    ["Expires", draft.expires, "Invite links"],
  ];
  return (
    <section className="overflow-hidden rounded-lg border">
      <header className="flex flex-wrap items-start justify-between gap-2 border-b px-4 py-3">
        <div>
          <h3 className="font-semibold">Batch Overview</h3>
          <p className="text-muted-foreground">Confirm details before sending.</p>
        </div>
        <Badge variant={review.canQueue ? "success-outline" : "warning-outline"}>
          {review.canQueue ? "Ready to Send" : "Needs review"}
        </Badge>
      </header>
      <dl className="grid gap-px bg-border sm:grid-cols-2">
        {rows.map(([label, value, note]) => (
          <div key={label} className="min-w-0 bg-card px-4 py-3">
            <dt className="mb-1 text-xs font-medium text-muted-foreground">{label}</dt>
            <dd className="flex flex-wrap items-center gap-2">
              {label === "Recipients" && (
                <div className="flex -space-x-2 [&_span[data-slot=avatar]]:ring-2 [&_span[data-slot=avatar]]:ring-card">
                  {review.members.slice(0, 3).map((member) => (
                    <Portrait key={member.id} initials={member.initials} />
                  ))}
                </div>
              )}
              <div className="min-w-0 wrap-anywhere">
                <p className="font-semibold">{value}</p>
                <p className="text-xs text-muted-foreground">{note}</p>
              </div>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Recipients({ review }: { review: BatchReview }) {
  return (
    <section className="overflow-hidden rounded-lg border">
      <header className="border-b px-4 py-3">
        <h3 className="font-semibold">Recipients</h3>
        <p className="text-muted-foreground">Teammates receive the role shown here.</p>
      </header>
      <Table className="table-fixed max-sm:block" aria-label="Recipients">
        <TableHeader className="max-sm:hidden">
          <TableRow className="bg-muted/40 [&_th]:h-7 [&_th]:text-xs [&_th]:text-muted-foreground">
            <TableHead className="pl-3">User</TableHead>
            <TableHead className="w-[30%]">Access</TableHead>
            <TableHead className="w-24">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="max-sm:block">
          {review.members.map(({ id, name, initials, email, role, status }) => (
            <TableRow
              key={id}
              className="hover:bg-transparent max-sm:grid max-sm:grid-cols-1 max-sm:gap-2 max-sm:p-3 max-sm:[&_td]:p-0"
            >
              <TableCell className="min-w-0 pl-3 whitespace-normal">
                <div className="flex items-center gap-2">
                  <Portrait initials={initials} />
                  <div className="min-w-0 wrap-anywhere">
                    <p className="font-medium">{name}</p>
                    <p className="text-xs text-muted-foreground">{email || "Missing email"}</p>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                {role ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {role.name}
                    <Badge variant={role.badge}>{role.summary}</Badge>
                  </div>
                ) : (
                  "Unassigned"
                )}
              </TableCell>
              <TableCell>
                <Badge
                  className="h-auto max-w-full text-center whitespace-normal"
                  variant={status === "Ready" ? "success-outline" : "warning-outline"}
                >
                  {status}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}

export function InviteReview({ draft, review }: ReviewProps) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="min-w-0 space-y-5">
        <header className="space-y-1">
          <h2 className="text-base font-semibold">Review Invite Batch</h2>
          <p className="text-muted-foreground">
            Check every recipient and starting role before sending.
          </p>
        </header>
        <Overview draft={draft} review={review} />
        <Recipients review={review} />
      </div>
      <Readiness draft={draft} review={review} />
    </div>
  );
}
