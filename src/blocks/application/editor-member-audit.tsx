// ReUI free c-progress-2 and the technical sheet's CodeBlockCopyButton.
import { Activity, CalendarCheck, Mail, User } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/template-progress";
import { CopyValue } from "./technical-inspector";
import { Hint } from "./wizard-billing-fields";
import { SyncBadge } from "./editor-member-activity";
import { memberId, memberProgress, reviewAddress, type Member } from "./editor-member-model";

export function MemberAudit({
  member,
  hasPhoto,
  synced,
  updated,
  suspended,
}: {
  member: Member;
  hasPhoto: boolean;
  synced: boolean;
  updated: boolean;
  suspended: boolean;
}) {
  const percent = memberProgress(member, hasPhoto, synced);
  const facts = [
    {
      name: "User ID",
      value: memberId,
      short: memberId.slice(0, 8) + "…" + memberId.slice(-4),
      detail: "Stable identifier",
      icon: User,
      copy: true,
    },
    {
      name: "Primary Email",
      value: member.emails[0],
      detail: "Verified contact",
      icon: Mail,
      copy: true,
    },
    {
      name: "User Since",
      value: "March 18, 2026",
      detail: "Created by admin invite",
      icon: CalendarCheck,
    },
    {
      name: "Profile Updated",
      value: updated ? "Updated just now" : "Updated 3h ago",
      detail: "Last saved profile change",
      icon: Activity,
    },
  ];
  return (
    <aside aria-label="Member audit" className="min-w-0 space-y-5 lg:sticky lg:top-6 lg:self-start">
      <Card className="gap-0 rounded-2xl py-0">
        <CardHeader className="border-b p-4">
          <CardTitle>
            <h2>Audit Rail</h2>
          </CardTitle>
          <CardDescription>Stable identifiers and profile timestamps.</CardDescription>
        </CardHeader>
        <dl className="divide-y">
          {facts.map(({ icon: Icon, name, value, short, detail, copy }) => (
            <div key={name} className="space-y-1 px-4 py-3">
              <dt className="flex items-center gap-1 text-muted-foreground">
                <Icon className="me-1.5 size-4 text-foreground" />
                {name}
                <Hint name={name + ": " + detail} detail={detail} />
              </dt>
              <dd className="flex items-center gap-1 ps-6 font-medium">
                <span title={value} className="min-w-0 wrap-anywhere">
                  {short ?? value}
                </span>
                {copy && <CopyValue label={"Copy " + name} value={value} />}
              </dd>
            </div>
          ))}
        </dl>
      </Card>
      <Card className="gap-0 rounded-2xl py-0">
        <CardHeader className="border-b p-4">
          <CardTitle>
            <h2>Profile Health</h2>
          </CardTitle>
          <CardDescription>Identity quality and access readiness.</CardDescription>
        </CardHeader>
        <div className="space-y-4 p-4">
          <Progress
            aria-label="Profile completion"
            value={percent}
            className="justify-between gap-4 font-medium"
          >
            <span>Completion</span>
            <span>{percent}%</span>
          </Progress>
          <dl className="space-y-2 [&>div]:flex [&>div]:justify-between [&_dt]:text-muted-foreground [&_dd]:font-medium">
            <div>
              <dt>Identity Sync</dt>
              <dd>
                <SyncBadge synced={synced} />
              </dd>
            </div>
            <div>
              <dt>Access Review</dt>
              <dd>{suspended ? "Suspended" : "Due May 02"}</dd>
            </div>
            <div>
              <dt>Recovery</dt>
              <dd>{reviewAddress(member.recovery).error ? "Needs review" : "Configured"}</dd>
            </div>
          </dl>
        </div>
      </Card>
    </aside>
  );
}
