import { useState } from "react";
import {
  ShieldCheck,
  ChartColumn,
  CreditCard,
  Puzzle,
  UserPlus,
  Search,
  Filter,
} from "lucide-react";
import {
  domainTextMatches,
  type DomainField,
  DomainRecordGrid,
} from "@/blocks/data/grid-advanced-model-grid";
import { Alert, AlertTitle, AlertDescription, AlertAction } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenuItem,
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
} from "@/components/ui/dropdown-menu";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { DriveApprovers } from "@/templates/collaboration/drive-settings-free";
import {
  type PageValues,
  useFields,
  type Member,
  initialMembers,
  owner,
  type Role,
  controls,
} from "./account-admin-state";
import {
  Initials,
  ActionMenu,
  Section,
  ChoiceRow,
  mutedClass,
  SwitchRow,
  Row,
} from "./account-admin-fields";

const accessAreas = [
  { name: "Approvals", caption: "Review flows", icon: ShieldCheck },
  { name: "Reports", caption: "Shared insights", icon: ChartColumn },
  { name: "Billing", caption: "Plans and invoices", icon: CreditCard },
  { name: "Apps", caption: "Connected tools", icon: Puzzle },
];
export function Members({ profile }: { profile: PageValues }) {
  const { page, update, setCheck } = useFields();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 5 });
  const [inviting, setInviting] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const members = (page.roster ?? initialMembers).map((member) =>
    member.id === owner.id
      ? {
          ...member,
          name: profile.text["Full Name"] ?? owner.name,
          email: profile.text["Email Address"] ?? owner.email,
        }
      : member,
  );
  const visible = members.filter(
    (member) =>
      (status === "All statuses" || member.status === status) && domainTextMatches(member, search),
  );
  function changeRoster(change: (roster: Member[]) => Member[]) {
    update((state) => ({ ...state, roster: change(state.roster ?? initialMembers) }));
    setPagination((state) => ({ ...state, pageIndex: 0 }));
  }
  function invite() {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Enter a name and a valid email address.");
      return;
    }
    if (members.some((member) => member.email.toLowerCase() === cleanEmail)) {
      setError("This email is already on the member list.");
      return;
    }
    const member: Member = {
      name: cleanName,
      email: cleanEmail,
      id: "invite:" + cleanEmail,
      role: (page.text["Default Role"] ?? "Editor") as Role,
      job: "Workspace member",
      team: "Workspace",
      status: "Invited",
      activity: "Invited just now",
    };
    changeRoster((items) => [member, ...items]);
    setInviting(false);
    setSearch("");
    setStatus("All statuses");
  }
  const fields: DomainField<Member>[] = [
    {
      id: "member",
      title: "Member",
      size: 295,
      value: (member) => member.name,
      render: (member) => (
        <div className="flex items-center gap-3">
          <Initials name={member.name} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate font-medium">{member.name}</span>
              <Badge
                variant={
                  member.role === "Admin"
                    ? "info-light"
                    : member.role === "Viewer"
                      ? "warning-light"
                      : member.role === "Owner"
                        ? "secondary"
                        : "outline"
                }
              >
                {member.role}
              </Badge>
            </div>
            <p className="truncate text-muted-foreground">{member.email}</p>
          </div>
        </div>
      ),
    },
    {
      id: "job",
      title: "Role",
      size: 188,
      value: (member) => member.job,
      render: (member) => (
        <>
          <span className="block truncate">{member.job}</span>
          <span className="block truncate text-muted-foreground">{member.team}</span>
        </>
      ),
    },
    {
      id: "activity",
      title: "Activity",
      size: 154,
      value: (member) => member.status,
      render: (member) => (
        <>
          <Badge
            variant={
              member.status === "Active"
                ? "success-light"
                : member.status === "Invited"
                  ? "info-light"
                  : "warning-light"
            }
          >
            {member.status}
          </Badge>
          <p className="truncate text-muted-foreground">{member.activity}</p>
        </>
      ),
    },
    {
      id: "actions",
      title: "Actions",
      header: () => <span className="sr-only">Actions</span>,
      size: 50,
      value: (member) => member.id,
      render: (member) => (
        <ActionMenu label={member.name}>
          {member.role === "Owner" ? (
            <DropdownMenuItem disabled>Workspace owner</DropdownMenuItem>
          ) : (
            <>
              {(["Admin", "Editor", "Viewer"] as const)
                .filter((role) => role !== member.role)
                .map((role) => (
                  <DropdownMenuItem
                    key={role}
                    onSelect={() =>
                      changeRoster((items) =>
                        items.map((item) => (item.id === member.id ? { ...item, role } : item)),
                      )
                    }
                  >
                    Make {role.toLowerCase()}
                  </DropdownMenuItem>
                ))}
              {member.status === "Needs review" && (
                <DropdownMenuItem
                  onSelect={() =>
                    changeRoster((items) =>
                      items.map((item) =>
                        item.id === member.id
                          ? { ...item, status: "Active", activity: "Reviewed just now" }
                          : item,
                      ),
                    )
                  }
                >
                  Approve access
                </DropdownMenuItem>
              )}
              <DropdownMenuItem variant="destructive" onSelect={() => setRemoving(member)}>
                Remove member
              </DropdownMenuItem>
            </>
          )}
        </ActionMenu>
      ),
    },
  ];
  return (
    <>
      <Section title="Invite Defaults" description="Keep new member access clear and predictable.">
        <ChoiceRow
          title="Default Role"
          description="Use one safe default for new members."
          options={["Editor", "Viewer", "Admin"]}
        />
        <ChoiceRow
          title="Team Visibility"
          description="Control how much member detail is exposed."
          options={["Limited roster", "Full roster", "Team only"]}
        />
        <div className="space-y-6 px-5 py-4">
          <div>
            <p className="font-medium">Workspace Access</p>
            <p className={mutedClass}>Choose the default areas new members can use.</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {accessAreas.map(({ name, caption, icon: Icon }, i) => {
              const selected = page.checks[name] ?? i < 2;
              return (
                <label
                  key={name}
                  className={
                    "relative flex min-w-0 cursor-pointer flex-col items-start gap-1 rounded-xl border p-3 " +
                    (selected ? "border-foreground/30 bg-muted" : "bg-card")
                  }
                >
                  <Checkbox
                    aria-label={name}
                    checked={selected}
                    className="absolute right-2 top-2"
                    onCheckedChange={(value) => setCheck(name, value === true)}
                  />
                  <IconTile className="mb-1">
                    <Icon />
                  </IconTile>
                  <span className="font-medium">{name}</span>
                  <span className="text-xs text-muted-foreground">{caption}</span>
                </label>
              );
            })}
          </div>
        </div>
      </Section>
      <Section
        title="Workspace Members"
        description="Search, review, and update workspace access."
        action={
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setInviting(true);
              setEmail("");
              setName("");
              setError("");
            }}
          >
            <UserPlus />
            Invite member
          </Button>
        }
      >
        <div className="flex flex-wrap items-center gap-2 px-5 py-4">
          <InputGroup className="w-full sm:max-w-96">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              aria-label="Search members"
              placeholder="Search members…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPagination({ ...pagination, pageIndex: 0 });
              }}
            />
          </InputGroup>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline">
                <Filter />
                {status === "All statuses" ? "Status" : status}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {["All statuses", "Active", "Invited", "Needs review"].map((item) => (
                <DropdownMenuItem
                  key={item}
                  onSelect={() => {
                    setStatus(item);
                    setPagination({ ...pagination, pageIndex: 0 });
                  }}
                >
                  {item}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <span className="ml-auto text-muted-foreground">
            {visible.length} {visible.length === 1 ? "member" : "members"}
          </span>
        </div>
        <DomainRecordGrid
          data={visible}
          fields={fields}
          getRowId={(member) => member.id}
          pagination={pagination}
          onPaginationChange={setPagination}
          paginationControls={{ sizes: [5, 10, 25] }}
          scrollArea="horizontal"
          className="min-w-0 [&_table]:min-w-[600px]"
        />
      </Section>
      <Dialog open={inviting} onOpenChange={setInviting}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite member</DialogTitle>
            <DialogDescription>
              Add a member to the workspace with the {page.text["Default Role"] ?? "Editor"} role.
            </DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="admin-invite-name">Member name</FieldLabel>
            <Input
              id="admin-invite-name"
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="admin-invite-email">Email address</FieldLabel>
            <Input
              type="email"
              id="admin-invite-email"
              autoComplete="off"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  invite();
                }
              }}
            />
          </Field>
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setInviting(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={invite}>
              Invite
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!removing}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove {removing?.name}?</DialogTitle>
            <DialogDescription>
              This member will leave the roster when you update these settings.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRemoving(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                changeRoster((items) => items.filter((member) => member.id !== removing?.id));
                setRemoving(null);
              }}
            >
              Remove member
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

const permissionGroups = [
  {
    title: "Workspace access",
    description: "Core admin actions for setup, members, and connected tools.",
    rows: [
      { title: "Edit workspace settings", defaults: [true, true, false] },
      { title: "Invite and remove members", defaults: [true, true, false] },
      { title: "Manage integrations", defaults: [true, true, false] },
    ],
  },
  {
    title: "Approval controls",
    description: "Review coverage for routing, billing, and security changes.",
    rows: [
      { title: "Approve routing changes", defaults: [true, true, true] },
      { title: "Review billing changes", defaults: [true, false, false] },
      { title: "Review security alerts", defaults: [true, true, false] },
    ],
  },
];
export function Permissions({ members }: { members: Member[] }) {
  const { page, setCheck, setList } = useFields();
  return (
    <>
      {!page.checks.dismissed && (
        <Alert variant="warning" className="-mb-4">
          <ShieldCheck />
          <AlertTitle>Access review is enabled.</AlertTitle>
          <AlertDescription>
            High-risk admin changes now require review from an active owner.
          </AlertDescription>
          <AlertAction>
            <Button type="button" size="sm" onClick={() => setCheck("dismissed", true)}>
              Dismiss
            </Button>
          </AlertAction>
        </Alert>
      )}
      <Section
        title="Role Permissions"
        description="Review which capabilities are enabled for each access level."
        enclosed={false}
      >
        <div className="space-y-4">
          {permissionGroups.map((group) => (
            <Card
              key={group.title}
              className="min-w-0 gap-4 rounded-2xl border px-4 py-4 shadow-none ring-0 sm:px-5"
            >
              <div className="space-y-0.5">
                <h3 className="font-medium">{group.title}</h3>
                <p className={mutedClass}>{group.description}</p>
              </div>
              <Table aria-label={group.title} className="table-fixed">
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col" className="w-[44%] pl-0 text-foreground">
                      Capability
                    </TableHead>
                    {controls.map((role) => (
                      <TableHead key={role} scope="col" className="px-0 text-center text-xs">
                        {role}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {group.rows.map(({ title, defaults }) => (
                    <TableRow key={title}>
                      <TableHead
                        scope="row"
                        className="h-12 whitespace-normal pl-0 text-left font-normal text-foreground"
                      >
                        {title}
                      </TableHead>
                      {controls.map((role, i) => {
                        const key = role + " can " + title.toLowerCase();
                        return (
                          <TableCell key={role} className="px-0 text-center">
                            <Checkbox
                              aria-label={key}
                              checked={page.checks[key] ?? defaults[i]}
                              onCheckedChange={(value) => setCheck(key, value === true)}
                            />
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          ))}
        </div>
      </Section>
      <Section
        title="Security Controls"
        description="Reduce risk on shared devices and long-running admin sessions."
      >
        <SwitchRow
          title="Require 2FA"
          description="Force a second factor for admins and reviewers."
          initial
        />
        <ChoiceRow
          title="Session Timeout"
          description="Sign out long-running admin sessions."
          options={["8 hours", "4 hours", "1 hour", "30 minutes"]}
        />
        <SwitchRow
          title="Trusted Device Review"
          description="Review new browsers before saving trust."
          initial
        />
      </Section>
      <Section
        title="Approval Routing"
        description="Keep the right reviewers attached to sensitive changes."
      >
        <Row
          title="Approval Reviewers"
          description="Default reviewers for workflow and access changes."
        >
          <DriveApprovers
            inputLabel="Approval Reviewers"
            value={page.lists.reviewers ?? [owner.id, "owen", "rosa"]}
            onChange={(value) => setList("reviewers", value)}
            members={members.map((member) => ({
              ...member,
              role: member.job,
              department: member.team,
              access: member.role === "Owner" || member.role === "Admin" ? member.role : "Member",
              status:
                member.status === "Active"
                  ? "Active"
                  : member.status === "Invited"
                    ? "Invited"
                    : "Limited",
            }))}
          />
        </Row>
        <ChoiceRow
          title="Review Digest"
          description="Choose how pending approvals are bundled."
          options={["Hourly", "Daily", "Instant"]}
        />
        <SwitchRow
          title="Dual Approval"
          description="Require two approvers for critical changes."
          initial
        />
      </Section>
    </>
  );
}
