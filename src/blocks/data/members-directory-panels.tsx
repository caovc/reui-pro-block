import { useState, type ReactNode } from "react";
import { Pencil, ShieldCheck, KeyRound, TriangleAlert, LockKeyhole } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldDescription, FieldLabel, FieldSet, FieldLegend } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { Choice } from "./grid-advanced-shared";
import { DirectoryStatus, Initials, PeopleForm, type ReturnPoint } from "./members-controls";
import { DetailRows, DirectoryDetails } from "./members-details";
import {
  memberRoles,
  seatLabel,
  allTeams,
  type Member,
  type MemberOperation,
  type MemberRole,
  type TeamName,
} from "./members-directory-model";

export function RoleBadge({ role }: { role: Member["role"] }) {
  return (
    <Badge
      variant={
        role === "Member"
          ? "secondary"
          : role === "Billing"
            ? "warning-outline"
            : role === "Admin"
              ? "focus-outline"
              : "outline"
      }
    >
      {role}
    </Badge>
  );
}

export function StateBadge({ status }: { status: Member["status"] }) {
  return (
    <DirectoryStatus
      color={
        {
          Active: "bg-success",
          Suspended: "bg-destructive",
          Invited: "bg-warning",
          Deactivated: "bg-muted-foreground",
        }[status]
      }
    >
      {status}
    </DirectoryStatus>
  );
}

const teamColor: Record<TeamName, string> = {
  Design: "bg-sky-500/15 text-sky-800 dark:text-sky-300",
  Engineering: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  Finance: "bg-yellow-400/25 text-yellow-900 dark:text-yellow-200",
  "IT/Security": "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  Marketing: "bg-amber-500/20 text-amber-800 dark:text-amber-300",
  Product: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  Sales: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
};
export function TeamBadges({ teams }: { teams: TeamName[] }) {
  return teams.length ? (
    <div className="flex flex-wrap gap-1">
      {teams.map((team) => (
        <Badge key={team} variant="secondary" className={teamColor[team]}>
          {team}
        </Badge>
      ))}
    </div>
  ) : (
    <span className="text-muted-foreground">No team</span>
  );
}
export function Authentication({ member: { provider, factor } }: { member: Member }) {
  const password = provider === "Password";
  const noFactor = factor === "No 2FA";
  return (
    <div className="flex flex-wrap gap-1">
      <Badge variant={password ? "warning-outline" : "success-outline"}>
        {password ? <LockKeyhole /> : <ShieldCheck />}
        {provider}
      </Badge>
      <Badge
        variant={
          noFactor
            ? "destructive-outline"
            : factor === "SMS"
              ? "warning-outline"
              : factor === "Authenticator"
                ? "focus-outline"
                : "success-outline"
        }
      >
        {noFactor ? <TriangleAlert /> : <KeyRound />}
        {factor}
      </Badge>
    </div>
  );
}

const titles: Record<string, string> = {
  "ada.jordan": "QA Engineer",
  "devon.keir": "Security Engineer",
  "eliza.walton": "Marketing Analyst",
  "kei.tanaka": "Design Partner",
  "leo.garner": "Engineering Manager",
  "milo.rivera": "Account Executive",
  "mira.soto": "Director of Product",
  "noah.vale": "Design Lead",
  "omar.hayes": "Product Analyst",
  "priya.park": "Finance Manager",
  "sara.choi": "Product Lead",
  "zara.taylor": "Design Partner",
};
export function MemberProfile({
  member,
  controls,
  edit,
}: {
  member: Member;
  controls: ReturnPoint;
  edit: () => void;
}) {
  const rows: [string, ReactNode][] = [
    ["Role", <RoleBadge key="role" role={member.role} />],
    ["Status", <StateBadge key="status" status={member.status} />],
    [
      "Permission scope",
      member.status !== "Active"
        ? "None"
        : {
            Owner: "Full workspace",
            Admin: "Administration",
            Member: "Workspace",
            Guest: "Assigned teams",
            Billing: "Billing only",
          }[member.role],
    ],
    ["Teams", member.teams.join(", ") || "None"],
    ["Sign-in", member.provider],
    ["Two-factor", member.factor === "No 2FA" ? "Not enrolled" : member.factor],
    ["Provisioning", member.provider === "Password" ? "Manual" : "Single sign-on"],
    ["Seat", seatLabel(member)],
    ["Last active", member.active],
    [
      "Member ID",
      <span key="identifier" className="font-mono text-xs font-normal">
        usr_{member.id}
      </span>,
    ],
  ];
  if (member.resends) rows.push(["Invites resent", member.resends]);
  return (
    <DirectoryDetails
      title="Member Profile"
      member
      description="Review role, teams, and authentication for this member."
      controls={controls}
      actions={
        <>
          <Button className="flex-1" disabled={member.role === "Owner"} onClick={edit}>
            <Pencil />
            Edit role
          </Button>
          <Button className="flex-1" variant="outline" onClick={controls.close}>
            Close
          </Button>
        </>
      }
    >
      <div className="flex items-center gap-3 border-b px-4 pt-9 pb-5">
        <Initials name={member.name} className="size-12" />
        <div className="min-w-0 wrap-anywhere">
          <h3 className="font-semibold">{member.name}</h3>
          <p className="text-xs text-muted-foreground">{titles[member.id] ?? "New invitation"}</p>
          <p className="text-xs text-muted-foreground">{member.email}</p>
        </div>
      </div>
      <div className="px-4 py-3 [&_dl]:gap-4">
        <DetailRows rows={rows} />
      </div>
    </DirectoryDetails>
  );
}

export function MemberForm({
  member,
  controls,
  apply,
}: {
  member?: Member;
  controls: ReturnPoint;
  apply: (op: MemberOperation) => string;
}) {
  const [role, setRole] = useState<MemberRole>(
    member && member.role !== "Owner" ? member.role : "Member",
  );
  const [emails, setEmails] = useState("");
  const [teams, setTeams] = useState<TeamName[]>([]);
  const [error, setError] = useState("");
  return (
    <PeopleForm
      controls={controls}
      title={member ? "Edit role" : "Invite people"}
      description={
        member
          ? "Choose a workspace role for " + member.name + "."
          : "Add demo addresses to this directory. No email is sent."
      }
      accept={member ? "Save role" : "Invite people"}
      error={error}
      submit={() =>
        setError(
          apply(
            member
              ? { kind: "role", ids: [member.id], role }
              : { kind: "invite", emails, role, teams },
          ),
        )
      }
    >
      {!member && (
        <Field>
          <FieldLabel htmlFor="directory-emails">Emails</FieldLabel>
          <Textarea
            autoComplete="off"
            id="directory-emails"
            value={emails}
            placeholder="jules@birch.example"
            onChange={(event) => {
              setEmails(event.target.value);
              setError("");
            }}
          />
          <FieldDescription>Separate email addresses with commas or line breaks.</FieldDescription>
        </Field>
      )}
      <Field>
        <FieldLabel>Role</FieldLabel>
        <Choice
          className="w-full"
          options={[...memberRoles]}
          value={role}
          onChange={(value) => {
            setRole(value as MemberRole);
            setError("");
          }}
          label="Workspace role"
        />
      </Field>
      {!member && (
        <FieldSet>
          <FieldLegend>Teams</FieldLegend>
          <div className="grid gap-2 min-[375px]:grid-cols-2">
            {allTeams.map((team) => (
              <label
                className={cn(
                  "flex items-center gap-2 text-sm",
                  teams.includes(team) && "font-medium",
                )}
                key={team}
              >
                <Checkbox
                  checked={teams.includes(team)}
                  onCheckedChange={(value) =>
                    setTeams(value ? [...teams, team] : teams.filter((name) => name !== team))
                  }
                />
                {team}
              </label>
            ))}
          </div>
        </FieldSet>
      )}
    </PeopleForm>
  );
}
