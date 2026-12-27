import { useState } from "react";
import {
  CirclePause,
  ContactRound,
  Mail,
  Pencil,
  PlayCircle,
  Send,
  Trash2,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { BlockProps } from "@/data/types";
import { Choice } from "./grid-advanced-shared";
import { ConfirmPeople, PeopleMenu } from "./members-controls";
import { usePeoplePanel, useDirectory } from "./members-state";
import { DirectoryGrid } from "./members-grid";
import { labelOptions } from "./members-people-model";
import {
  directory,
  memberRoles,
  seatLabel,
  allTeams,
  memberStates,
  changeMembers,
  rosterSummary,
  planSeats,
  type Member,
  type MemberOperation,
  type MemberRole,
} from "./members-directory-model";
import {
  Authentication,
  RoleBadge,
  StateBadge,
  TeamBadges,
  MemberProfile,
  MemberForm,
} from "./members-directory-panels";

type Panel =
  | { kind: "profile" | "role"; row: Member }
  | { kind: "invite" }
  | { kind: "confirm"; description: string; label: string; op: MemberOperation };

export default function MemberDirectory(_props: BlockProps) {
  const state = useDirectory(directory);
  const { panel, show, controls, fallback } = usePeoplePanel<Panel>();
  const [role, setRole] = useState<MemberRole>("Member");
  const { occupied, invitations } = rosterSummary(state.rows);
  const count = state.selected.length;
  const noun = count === 1 ? "member" : "members";

  function apply(op: MemberOperation) {
    const result = changeMembers(state.rows, op);
    if (!result.ok) return result.error;
    state.save(result.rows, op.kind === "invite");
    controls.close();
    const n = result.count;
    if (op.kind === "invite" || op.kind === "resend")
      toast.success(
        n +
          " local " +
          (n === 1 ? "invitation" : "invitations") +
          (op.kind === "invite" ? " added." : " renewed."),
        { description: "No email was sent." },
      );
    else
      toast.success(
        n +
          " " +
          (n === 1 ? "member" : "members") +
          " " +
          {
            role: "updated",
            suspend: "suspended",
            deactivate: "deactivated",
            remove: "removed",
            restore: "restored",
          }[op.kind] +
          ".",
      );
    return "";
  }

  function update(op: MemberOperation, bulk = false) {
    const error = apply(op);
    if (error) toast.error(error);
    else if (bulk) fallback.current?.focus();
  }
  function confirm(
    op: MemberOperation,
    label: string,
    description: string,
    from: HTMLElement | null,
  ) {
    show({ kind: "confirm", op, label, description }, from);
  }
  function menu(row: Member) {
    const owner = row.role === "Owner";
    const restore = row.status === "Deactivated" || row.status === "Suspended";
    return (
      <PeopleMenu
        label={"Actions for " + row.name}
        actions={[
          {
            label: "View Profile",
            icon: ContactRound,
            opensPanel: true,
            run: (from) => show({ kind: "profile", row }, from),
          },
          {
            label: "Edit Role",
            icon: Pencil,
            opensPanel: true,
            disabled: owner,
            run: (from) => show({ kind: "role", row }, from),
          },
          {
            label: "Resend Invite",
            icon: Send,
            disabled: row.status !== "Invited",
            run: () => update({ kind: "resend", ids: [row.id] }),
          },
          restore
            ? {
                label: "Restore access",
                icon: PlayCircle,
                run: () => update({ kind: "restore", ids: [row.id] }),
              }
            : {
                label: "Suspend",
                icon: CirclePause,
                opensPanel: true,
                disabled: row.status !== "Active" || owner,
                run: (from) =>
                  confirm(
                    { kind: "suspend", ids: [row.id] },
                    "Suspend",
                    "Temporarily pause workspace access for " + row.name + "?",
                    from,
                  ),
              },
          {
            label: "Remove",
            icon: Trash2,
            destructive: true,
            disabled: owner,
            opensPanel: true,
            run: (from) =>
              confirm(
                { kind: "remove", ids: [row.id] },
                "Remove",
                "Remove " + row.name + " from this local directory?",
                from,
              ),
          },
        ]}
      />
    );
  }

  return (
    <>
      <DirectoryGrid
        state={state}
        summary={[occupied + " of " + planSeats + " seats", invitations + " pending invites"]}
        action={
          <Button ref={fallback} onClick={(event) => show({ kind: "invite" }, event.currentTarget)}>
            <UserPlus />
            Invite people
          </Button>
        }
        fields={[
          { id: "email", label: "Email", type: "text", icon: <Mail /> },
          {
            id: "role",
            label: "Role",
            type: "select",
            options: labelOptions(["Owner", ...memberRoles]),
          },
          { id: "status", label: "Status", type: "select", options: labelOptions(memberStates) },
          { id: "teams", label: "Team", type: "multiselect", options: labelOptions(allTeams) },
        ]}
        entry={(row) => ({ role: row.role, status: row.status, teams: row.teams })}
        view={(row, from) => show({ kind: "profile", row }, from)}
        menu={menu}
        columns={[
          {
            id: "role",
            header: "Role",
            accessorKey: "role",
            size: 120,
            cell: ({ row }) => <RoleBadge role={row.original.role} />,
          },
          {
            id: "teams",
            header: "Teams",
            accessorFn: (row) => row.teams.join(" "),
            enableSorting: false,
            size: 200,
            cell: ({ row }) => <TeamBadges teams={row.original.teams} />,
          },
          {
            id: "status",
            header: "Status",
            accessorKey: "status",
            size: 120,
            cell: ({ row }) => <StateBadge status={row.original.status} />,
          },
          {
            id: "auth",
            header: "Auth",
            accessorKey: "provider",
            enableSorting: false,
            size: 220,
            cell: ({ row }) => <Authentication member={row.original} />,
          },
          {
            id: "active",
            header: "Last Active",
            accessorFn: (row) => row.minutes ?? Infinity,
            size: 130,
            cell: ({ row }) => <span className="text-muted-foreground">{row.original.active}</span>,
          },
          { id: "seat", header: "Seat", accessorFn: seatLabel, size: 132 },
        ]}
        bulk={
          <>
            <div className="me-auto max-sm:w-full">
              <p className="font-medium">
                {count} {noun} selected
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Change role, resend invites, or revoke access in one step.
              </p>
            </div>
            <Choice
              value={role}
              label="Bulk role"
              className="w-41 max-sm:flex-1"
              options={[...memberRoles]}
              onChange={(value) => setRole(value as MemberRole)}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => update({ kind: "role", role, ids: state.selection }, true)}
            >
              <Pencil />
              Change role
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => update({ kind: "resend", ids: state.selection }, true)}
            >
              <Send />
              Resend invite
            </Button>
            <Button
              size="sm"
              onClick={(event) =>
                confirm(
                  { kind: "deactivate", ids: state.selection },
                  "Deactivate",
                  "Deactivate " + count + " selected " + noun + " and release their seats?",
                  event.currentTarget,
                )
              }
            >
              <CirclePause />
              Deactivate
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label="Clear selection"
              onClick={() => {
                state.select([]);
                fallback.current?.focus();
              }}
            >
              Clear
            </Button>
          </>
        }
      />
      {panel?.kind === "profile" && (
        <MemberProfile
          member={panel.row}
          controls={controls}
          edit={() => show({ kind: "role", row: panel.row })}
        />
      )}
      {(panel?.kind === "invite" || panel?.kind === "role") && (
        <MemberForm
          controls={controls}
          member={panel.kind === "role" ? panel.row : undefined}
          apply={apply}
        />
      )}
      {panel?.kind === "confirm" && (
        <ConfirmPeople
          controls={controls}
          title={panel.label + " access"}
          description={panel.description}
          accept={panel.label}
          onAccept={() => update(panel.op)}
        />
      )}
    </>
  );
}
