import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowDownWideNarrow,
  ArrowLeft,
  Copy,
  Download,
  Ellipsis,
  Flag,
  Mail,
  Phone,
  Search,
  SlidersHorizontal,
  UserPlus,
} from "lucide-react";
import { NativeTable, useGridTable, type GridColumn } from "@/blocks/data/grid-base-engine";
import { DataGrid } from "@/components/reui/data-grid/data-grid";
import { MiniTrend } from "@/blocks/data/sparkline-primitives";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useIsMobile } from "@/hooks/use-mobile";
import { golfTime } from "./golf-robot-fleet-model";
import {
  golfClubToday,
  readGolfClubMembers,
  type GolfClubMember,
} from "./golf-robot-fleet-club-model";
import {
  golfMemberCsv,
  golfMemberRounds,
  golfMemberStatement,
  golfMembersToday,
  golfMemberships,
  golfMoney,
  setGolfClubMemberStatus,
} from "./golf-robot-fleet-club-members-model";
import {
  GolfMemberDialog,
  type GolfMemberDialogState,
} from "./golf-robot-fleet-club-member-dialog";
import { GolfClubAvatar, GolfClubCard, GolfClubFilter } from "./golf-robot-fleet-club-ui";
import { GolfBeaconButton, GolfFeedback } from "./golf-robot-fleet-context";
import type { GolfClubPageProps } from "./golf-robot-fleet-club";

type OpenMember = (state: GolfMemberDialogState, opener: HTMLElement | null) => void;
type MemberRow = { id: number; member: GolfClubMember };
const statuses = ["All", "Active", "On hold", "Lapsed"];
const accountScopes = ["Owing", "Over $1,000", "On hold", "In credit", "All"];
const memberDate = (value: string) =>
  new Date(`${value}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

function Status({ member }: { member: GolfClubMember }) {
  return (
    <Badge variant="secondary" className="golf-member-status" data-status={member.status}>
      {member.status}
    </Badge>
  );
}

function Scopes({
  label,
  value,
  values,
  onChange,
}: {
  label: string;
  value: string;
  values: string[];
  onChange: (value: string) => void;
}) {
  return (
    <RadioGroup
      value={value}
      onValueChange={onChange}
      orientation="horizontal"
      aria-label={label}
      className="golf-club-scopes"
    >
      {values.map((scope) => (
        <Label key={scope}>
          <RadioGroupItem className="sr-only" value={scope} />
          {scope}
        </Label>
      ))}
    </RadioGroup>
  );
}

function MemberIdentity({
  member,
  href,
}: Pick<GolfClubPageProps, "href"> & { member: GolfClubMember }) {
  return (
    <a className="golf-member-identity" href={href(`/members/${member.id}`)}>
      <GolfClubAvatar name={member.name} color={Number(member.number)} />
      <span>
        <strong>{member.name}</strong>
        <small>
          #{member.number}
          {member.locker ? `, locker ${member.locker}` : ""}
        </small>
      </span>
    </a>
  );
}

function MemberActions({
  member,
  open,
  book,
  onChange,
  account = false,
  exportStatement,
}: Pick<GolfClubPageProps, "book" | "onChange"> & {
  member: GolfClubMember;
  open: OpenMember;
  account?: boolean;
  exportStatement: (member: GolfClubMember) => void;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          ref={trigger}
          size="icon-xs"
          variant="ghost"
          data-golf-member-action={member.id}
          aria-label={
            account ? `Actions for ${member.name}'s account` : `Actions for ${member.name}`
          }
        >
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="golf-popup" align="end">
        {account ? (
          <>
            <DropdownMenuItem onSelect={() => open({ type: "payment", member }, trigger.current)}>
              Record payment
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => exportStatement(member)}>
              Export statement
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuItem onSelect={() => open({ type: "edit", member }, trigger.current)}>
          Edit member
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            const result = setGolfClubMemberStatus(
              book,
              member.id,
              member.status === "Active" ? "On hold" : "Active",
            );
            onChange(result.book, result.notice);
          }}
        >
          {member.status === "Active" ? "Put on hold" : "Reactivate member"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onSelect={() => open({ type: "remove", member }, trigger.current)}
        >
          Remove member
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Directory({
  book,
  href,
  onChange,
  open,
  exportStatement,
  account = false,
}: GolfClubPageProps & {
  open: OpenMember;
  exportStatement: (member: GolfClubMember) => void;
  account?: boolean;
}) {
  const mobile = useIsMobile(1024);
  const [query, setQuery] = useState("");
  const [tier, setTier] = useState("All tiers");
  const [sort, setSort] = useState(account ? "Balance" : "Name");
  const [scope, setScope] = useState(account ? "Owing" : "All");
  const members = readGolfClubMembers(book);
  const data = useMemo(
    () =>
      [...members]
        .sort((a, b) =>
          sort === "Balance"
            ? b.balanceCents - a.balanceCents
            : sort === "Rounds"
              ? b.rounds - a.rounds
              : sort === "Handicap"
                ? (a.handicap ?? Infinity) - (b.handicap ?? Infinity)
                : a.name.localeCompare(b.name),
        )
        .map((member) => ({ id: Number(member.number), member })),
    [members, sort],
  );
  const fields: GridColumn<MemberRow>[] = [
    {
      id: "member",
      title: "Member",
      width: mobile ? 208 : 240,
      minWidth: 145,
      sortable: false,
      cell: ({ member }) => <MemberIdentity member={member} href={href} />,
    },
    ...(account
      ? [
          ...(!mobile
            ? [
                {
                  id: "tier",
                  title: "Membership",
                  width: 100,
                  cell: ({ member }: MemberRow) => <span>{member.tier}</span>,
                },
                {
                  id: "payment",
                  title: "Last payment",
                  width: 120,
                  cell: ({ member }: MemberRow) => {
                    const last = (book.club?.accountEntries ?? [])
                      .filter((entry) => entry.memberId === member.id && entry.kind === "Payment")
                      .at(-1);
                    return (
                      <span className="golf-club-muted">
                        {last ? memberDate(last.date) : "No recent payment"}
                      </span>
                    );
                  },
                },
              ]
            : []),
          {
            id: "balance",
            title: "Balance",
            width: mobile ? 98 : 115,
            align: "right" as const,
            cell: ({ member }: MemberRow) => (
              <span className={member.balanceCents < 0 ? "golf-club-lime" : ""}>
                {golfMoney(member.balanceCents)}
              </span>
            ),
          },
        ]
      : [
          ...(!mobile
            ? [
                {
                  id: "tier",
                  title: "Membership",
                  width: 100,
                  cell: ({ member }: MemberRow) => <span>{member.tier}</span>,
                },
              ]
            : []),
          {
            id: "status",
            title: "Status",
            width: mobile ? 86 : 95,
            cell: ({ member }: MemberRow) => <Status member={member} />,
          },
          ...(!mobile
            ? [
                {
                  id: "handicap",
                  title: "Index",
                  width: 60,
                  align: "right" as const,
                  cell: ({ member }: MemberRow) => member.handicap ?? "—",
                },
                {
                  id: "rounds",
                  title: "Rounds",
                  width: 65,
                  align: "right" as const,
                  cell: ({ member }: MemberRow) => member.rounds,
                },
                {
                  id: "balance",
                  title: "House account",
                  width: 112,
                  align: "right" as const,
                  cell: ({ member }: MemberRow) => golfMoney(member.balanceCents),
                },
              ]
            : []),
        ]),
    {
      id: "_actions",
      width: 32,
      minWidth: 32,
      cell: ({ member }) => (
        <MemberActions {...{ member, book, onChange, open, account, exportStatement }} />
      ),
    },
  ];
  const filter = ({ member }: MemberRow) => {
    if (tier !== "All tiers" && member.tier !== tier) return false;
    if (
      !`${member.name} ${member.number} ${member.email}`
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    )
      return false;
    if (!account) return scope === "All" || member.status === scope;
    return (
      scope === "All" ||
      (scope === "Owing" && member.balanceCents > 0) ||
      (scope === "Over $1,000" && member.balanceCents > 100000) ||
      (scope === "On hold" && member.status === "On hold") ||
      (scope === "In credit" && member.balanceCents < 0)
    );
  };
  const table = useGridTable({
    data,
    fields: fields.map((field) => ({ ...field, sortable: false, hideable: false })),
    pageSize: 1000,
    filter,
  });
  return (
    <GolfClubCard
      className="golf-member-directory"
      label={account ? "House accounts" : "Member directory"}
    >
      <div className="golf-club-toolbar">
        <div className="golf-club-search">
          <Search aria-hidden />
          <Input
            aria-label="Search members"
            placeholder="Search by name, number or email"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <GolfClubFilter
          label="Tier"
          value={tier}
          options={["All tiers", ...golfMemberships.map((item) => item.name)]}
          onChange={setTier}
          icon={<SlidersHorizontal />}
        />
        <GolfClubFilter
          label="Sort"
          value={sort}
          options={["Name", "Handicap", "Rounds", "Balance"]}
          onChange={setSort}
          icon={<ArrowDownWideNarrow />}
        />
        {!account && (
          <Button
            className="golf-accent golf-club-add-player"
            onClick={(event) => open({ type: "add" }, event.currentTarget)}
          >
            <UserPlus />
            Add member
          </Button>
        )}
      </div>
      <div className="golf-member-table-scroll">
        <div className="golf-club-list-header">
          <h2>{account ? "By balance" : "Roster"}</h2>
          <Scopes
            label={account ? "Account scope" : "Membership status"}
            value={scope}
            values={account ? accountScopes : statuses}
            onChange={setScope}
          />
        </div>
        <DataGrid
          table={table}
          recordCount={table.getFilteredRowModel().rows.length}
          emptyMessage="No members match these filters."
          tableLayout={{
            width: "fixed",
            rowBorder: true,
            columnsResizable: false,
            columnsMovable: false,
            columnsPinnable: false,
            columnsVisibility: false,
          }}
          tableClassNames={{
            base: "golf-member-grid text-sm [&_th]:h-8 [&_th]:px-3 [&_td]:px-3 [&_td]:py-1.5",
            headerRow: "h-8",
          }}
        >
          <NativeTable />
        </DataGrid>
      </div>
      <div className="golf-club-footer">
        <span>{table.getFilteredRowModel().rows.length} members</span>
        <span>
          {account
            ? `${golfMoney(members.reduce((sum, row) => sum + Math.max(0, row.balanceCents), 0))} owing`
            : "Juniper Dunes Golf Club"}
        </span>
      </div>
    </GolfClubCard>
  );
}

function Memberships({ book }: Pick<GolfClubPageProps, "book">) {
  const members = readGolfClubMembers(book);
  return (
    <div className="golf-member-tier-list">
      {golfMemberships.map((tier) => {
        const roster = members.filter((member) => member.tier === tier.name);
        const active = roster.filter((member) => member.status === "Active").length;
        const held = roster.filter((member) => member.status === "On hold").length;
        const occupied = active + held;
        return (
          <GolfClubCard key={tier.name} label={`${tier.name} membership`}>
            <div className="golf-club-card-heading">
              <h2>{tier.name}</h2>
              <span className="golf-club-muted">
                {occupied} of {tier.places} places
              </span>
            </div>
            <Progress
              value={Math.min(100, (occupied / tier.places) * 100)}
              aria-label={`${tier.name} membership occupancy`}
            />
            <dl className="golf-member-tier-metrics">
              <div>
                <dt>Yearly dues</dt>
                <dd>{golfMoney(tier.duesCents)}</dd>
              </div>
              <div>
                <dt>Brings in</dt>
                <dd>
                  {golfMoney(active * tier.duesCents)}
                  <small>per year</small>
                </dd>
              </div>
              <div>
                <dt>New this year</dt>
                <dd>
                  {
                    roster.filter((member) => member.joined.startsWith(golfClubToday.slice(0, 4)))
                      .length
                  }
                </dd>
              </div>
            </dl>
            <p className="golf-club-muted">
              {active} active · {held} on hold · {roster.length - active - held} lapsed
            </p>
          </GolfClubCard>
        );
      })}
    </div>
  );
}

function MemberMetrics({
  member,
  book,
}: Pick<GolfClubPageProps, "book"> & { member: GolfClubMember }) {
  const rounds = golfMemberRounds(member);
  const payments = (book.club?.accountEntries ?? []).filter(
    (entry) => entry.memberId === member.id && entry.kind === "Payment",
  );
  return (
    <dl className="golf-club-metrics">
      <div>
        <dt>Handicap index</dt>
        <dd>{member.handicap ?? "—"}</dd>
        <dd className="golf-club-muted">
          {member.handicap === null ? "Index not recorded" : "Current club index"}
        </dd>
      </div>
      <div>
        <dt>Rounds this year</dt>
        <dd>{member.rounds}</dd>
        <dd className="golf-club-muted">
          {rounds.length ? `Last on ${memberDate(rounds[0].date)}` : "No rounds recorded"}
        </dd>
      </div>
      <div>
        <dt>Average score</dt>
        <dd>
          {rounds.length
            ? Math.round(rounds.reduce((sum, round) => sum + round.score, 0) / rounds.length)
            : "—"}
        </dd>
        <dd className="golf-club-muted">
          {rounds.length
            ? `Best ${Math.min(...rounds.map((round) => round.score))} in the last ${rounds.length}`
            : "A fresh scorecard"}
        </dd>
      </div>
      <div>
        <dt>House account</dt>
        <dd>{golfMoney(member.balanceCents)}</dd>
        <dd className="golf-club-muted">
          {payments.length ? `Last paid ${memberDate(payments.at(-1)!.date)}` : "No recent payment"}
        </dd>
      </div>
    </dl>
  );
}

function RecentRounds({ member }: { member: GolfClubMember }) {
  const rounds = golfMemberRounds(member);
  return (
    <GolfClubCard label="Recent rounds">
      <div className="golf-club-card-heading">
        <h2>Recent rounds</h2>
        <small>
          Last {rounds.length} of {member.rounds}
        </small>
      </div>
      {rounds.length ? (
        <ul className="golf-member-rounds">
          {rounds.map((round) => (
            <li key={round.id}>
              <span className="golf-member-round-icon">
                <Flag />
              </span>
              <span>
                <strong>
                  {memberDate(round.date)}, {round.holes} holes
                </strong>
                <small>
                  Off {golfTime(round.minute)}, {round.score} gross on par {round.par}
                </small>
              </span>
              <strong>{round.points} pts</strong>
            </li>
          ))}
        </ul>
      ) : (
        <p className="golf-club-empty">No rounds recorded yet.</p>
      )}
    </GolfClubCard>
  );
}

function ProfileOverview({
  member,
  book,
  href,
  open,
}: GolfClubPageProps & { member: GolfClubMember; open: OpenMember }) {
  const tier = golfMemberships.find((row) => row.name === member.tier)!;
  const tee = book.teeTimes.find((time) => time.member === member.name);
  return (
    <>
      <GolfClubCard label="Member profile">
        <div className="golf-club-card-heading">
          <h2>Profile</h2>
          <Button
            size="xs"
            variant="ghost"
            onClick={(event) => open({ type: "edit", member }, event.currentTarget)}
          >
            Edit member
          </Button>
        </div>
        <div className="golf-member-profile-name">
          <GolfClubAvatar name={member.name} />
          <div>
            <h2>{member.name}</h2>
            <p>
              <span>{member.tier}</span>
              <Status member={member} />
            </p>
          </div>
        </div>
        <div className="golf-member-contact">
          {member.email && (
            <a href={`mailto:${member.email}`}>
              <Mail />
              {member.email}
            </a>
          )}
          {member.phone && (
            <a href={`tel:${member.phone.replace(/[^+\d]/g, "")}`}>
              <Phone />
              {member.phone}
            </a>
          )}
        </div>
        <dl className="golf-member-profile-details">
          <div>
            <dt>Membership</dt>
            <dd>
              {member.tier}
              <small>{golfMoney(tier.duesCents)} per year</small>
            </dd>
          </div>
          <div>
            <dt>Member since</dt>
            <dd>
              {new Date(`${member.joined}T12:00:00Z`).toLocaleDateString("en-US", {
                month: "short",
                year: "numeric",
                timeZone: "UTC",
              })}
            </dd>
          </div>
          <div>
            <dt>Renewal</dt>
            <dd>Apr 15, 2027</dd>
          </div>
          <div>
            <dt>Locker</dt>
            <dd>{member.locker || "None assigned"}</dd>
          </div>
          <div>
            <dt>Last visit</dt>
            <dd>
              {tee
                ? "Today"
                : member.rounds
                  ? memberDate(golfMemberRounds(member)[0].date)
                  : "Not yet"}
            </dd>
          </div>
          <div>
            <dt>Tee time today</dt>
            <dd>
              {tee ? (
                <a href={href("/tee-sheet")}>
                  {golfTime(tee.minute)} · {tee.holes} holes
                </a>
              ) : (
                "Not booked"
              )}
            </dd>
          </div>
        </dl>
      </GolfClubCard>
      {member.handicap !== null && (
        <GolfClubCard label="Handicap index">
          <div className="golf-club-card-heading">
            <h2>Handicap index</h2>
            <span>{member.handicap}</span>
          </div>
          <MiniTrend
            values={[
              member.handicap + 2.1,
              member.handicap + 1.8,
              member.handicap + 1,
              member.handicap + 1.3,
              member.handicap + 0.6,
              member.handicap,
            ]}
            label={`${member.name}'s handicap index`}
            color="#c9f34c"
            height={100}
          />
        </GolfClubCard>
      )}
    </>
  );
}

function AccountDetail({
  member,
  book,
  open,
  exportStatement,
}: Pick<GolfClubPageProps, "book"> & {
  member: GolfClubMember;
  open: OpenMember;
  exportStatement: (member: GolfClubMember) => void;
}) {
  const rows = golfMemberStatement(book, member);
  return (
    <GolfClubCard label="Account transactions">
      <div className="golf-club-card-heading">
        <h2>Transactions</h2>
        <div className="golf-member-account-actions">
          <Button size="xs" variant="ghost" onClick={() => exportStatement(member)}>
            <Download />
            Export statement
          </Button>
          <Button
            size="xs"
            className="golf-accent"
            onClick={(event) => open({ type: "payment", member }, event.currentTarget)}
          >
            Record payment
          </Button>
        </div>
      </div>
      <div className="golf-member-transactions">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Description</th>
              <th>Charge</th>
              <th>Payment</th>
              <th>Balance</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{memberDate(row.date)}</td>
                <td>
                  <strong>{row.description}</strong>
                  <small>{row.kind}</small>
                </td>
                <td>{row.chargeCents ? golfMoney(row.chargeCents) : "—"}</td>
                <td>{row.paymentCents ? golfMoney(row.paymentCents) : "—"}</td>
                <td>{golfMoney(row.balanceCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="golf-club-muted">
        Balance includes the opening house balance and all recorded club transactions.
      </p>
    </GolfClubCard>
  );
}

function MemberProfile({
  member,
  book,
  href,
  path,
  onChange,
  open,
  exportStatement,
}: GolfClubPageProps & {
  member: GolfClubMember;
  open: OpenMember;
  exportStatement: (member: GolfClubMember) => void;
}) {
  const [tab, setTab] = useState("overview");
  const mobile = useIsMobile(1024);
  const requests = book.requests.filter((request) => request.member === member.name);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(member.number);
      onChange(book, `Member number ${member.number} copied.`);
    } catch {
      onChange(book, "The member number could not be copied. You can select it beside their name.");
    }
  };
  return (
    <main className="golf-club-page golf-member-page" data-club-view="member-profile">
      <GolfFeedback />
      <Tabs className="golf-club-layout" value={tab} onValueChange={setTab}>
        <div className="golf-club-title golf-member-detail-title">
          <h1>{member.name}</h1>
          <Button
            variant="ghost"
            size="xs"
            onClick={copy}
            aria-label={`Copy member number ${member.number}`}
          >
            #{member.number}
            <Copy />
          </Button>
        </div>
        <div className="golf-member-profile-navigation">
          <TabsList className="golf-club-tabs" aria-label={`${member.name} sections`}>
            {["Overview", "Rounds", "Account", "Requests"].map((item) => (
              <TabsTrigger key={item} value={item.toLowerCase()}>
                {item}
              </TabsTrigger>
            ))}
          </TabsList>
          <Button variant="ghost" size="icon-sm" asChild>
            <a href={href("/members")} aria-label="Back to members">
              <ArrowLeft />
            </a>
          </Button>
        </div>
        <div className="golf-club-content golf-member-profile-content">
          <TabsContent value="overview">
            <ProfileOverview {...{ member, book, href, path, onChange, open }} />
          </TabsContent>
          <TabsContent value="rounds">
            <RecentRounds member={member} />
          </TabsContent>
          <TabsContent value="account">
            <AccountDetail {...{ member, book, open, exportStatement }} />
          </TabsContent>
          <TabsContent value="requests">
            <GolfClubCard label="Requests today">
              <div className="golf-club-card-heading">
                <h2>Requests today</h2>
                <small>{requests.length} requests</small>
              </div>
              {requests.length ? (
                <ul className="golf-member-requests">
                  {requests.map((request) => (
                    <li key={request.id}>
                      <a href={href(`/requests/${request.id}`)}>
                        <strong>{request.id}</strong>
                        <span>{request.status}</span>
                        <span>{golfMoney(request.amountCents)}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="golf-club-empty">No requests today.</p>
              )}
            </GolfClubCard>
          </TabsContent>
        </div>
        <aside className="golf-club-highlights golf-member-profile-aside">
          <GolfClubCard label="At a glance">
            <div className="golf-club-card-heading">
              <h2>At a glance</h2>
            </div>
            <MemberMetrics {...{ member, book }} />
          </GolfClubCard>
          {(tab === "overview" || (!mobile && tab !== "rounds")) && (
            <RecentRounds member={member} />
          )}
          <GolfBeaconButton />
        </aside>
      </Tabs>
    </main>
  );
}

function RosterHighlights({ book, href }: Pick<GolfClubPageProps, "book" | "href">) {
  const members = readGolfClubMembers(book);
  const active = members.filter((row) => row.status === "Active");
  const owing = members.filter((row) => row.balanceCents > 0);
  return (
    <aside className="golf-club-highlights">
      <GolfClubCard label="At a glance">
        <div className="golf-club-card-heading">
          <h2>At a glance</h2>
        </div>
        <dl className="golf-club-metrics">
          <div>
            <dt>Active members</dt>
            <dd>{active.length}</dd>
            <dd className="golf-club-lime">{members.length} on the roster</dd>
          </div>
          <div>
            <dt>At the club today</dt>
            <dd>{golfMembersToday(book).size}</dd>
            <dd className="golf-club-muted">From today's tee sheet</dd>
          </div>
          <div>
            <dt>House accounts</dt>
            <dd>{golfMoney(owing.reduce((sum, row) => sum + row.balanceCents, 0))}</dd>
            <dd className="golf-club-muted">{owing.length} members owing</dd>
          </div>
          <div>
            <dt>Rounds this year</dt>
            <dd>{members.reduce((sum, member) => sum + member.rounds, 0)}</dd>
            <dd className="golf-club-lime">Across the membership</dd>
          </div>
        </dl>
      </GolfClubCard>
      <GolfClubCard label="Recently joined">
        <div className="golf-club-card-heading">
          <h2>Recently joined</h2>
        </div>
        <ul className="golf-member-recent">
          {[...members]
            .sort((a, b) => b.joined.localeCompare(a.joined))
            .slice(0, 4)
            .map((member) => (
              <li key={member.id}>
                <MemberIdentity member={member} href={href} />
                <span className="golf-club-muted">{memberDate(member.joined)}</span>
              </li>
            ))}
        </ul>
      </GolfClubCard>
      <GolfBeaconButton />
    </aside>
  );
}

export function GolfMembers(props: GolfClubPageProps) {
  const [tab, setTab] = useState("directory");
  const [dialog, setDialog] = useState<GolfMemberDialogState | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const openerMemberId = useRef<string | null>(null);
  const mobile = useIsMobile(1024);
  const members = readGolfClubMembers(props.book);
  const memberId = props.path.split("/")[2];
  const member = memberId ? members.find((row) => row.id === memberId) : undefined;
  const open: OpenMember = (state, target) => {
    opener.current = target;
    openerMemberId.current = target?.dataset.golfMemberAction ?? null;
    setDialog(state);
  };
  function exportStatement(member: GolfClubMember) {
    const rows = golfMemberStatement(props.book, member);
    const csv = golfMemberCsv([
      ["Member", "Number", "Date", "Description", "Charge (USD)", "Payment (USD)", "Balance (USD)"],
      ...rows.map((row) => [
        member.name,
        member.number,
        row.date,
        row.description,
        (row.chargeCents / 100).toFixed(2),
        (row.paymentCents / 100).toFixed(2),
        (row.balanceCents / 100).toFixed(2),
      ]),
    ]);
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `juniper-member-${member.number}-statement.csv`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    props.onChange(props.book, `Statement exported for ${member.name}.`);
  }
  let page: ReactNode;
  if (member)
    page = <MemberProfile key={member.id} {...props} {...{ member, open, exportStatement }} />;
  else if (memberId)
    page = (
      <main className="golf-club-page">
        <GolfFeedback />
        <GolfClubCard>
          <h1>Member not found</h1>
          <p>This member is no longer in the roster.</p>
          <a href={props.href("/members")}>Back to members</a>
        </GolfClubCard>
      </main>
    );
  else
    page = (
      <main className="golf-club-page golf-member-page" data-club-view="members">
        <GolfFeedback />
        <Tabs className="golf-club-layout" value={tab} onValueChange={setTab}>
          <div className="golf-club-title golf-member-title">
            <div className="golf-member-title-line">
              <h1>Members</h1>
              <span className="golf-member-today">
                {golfMembersToday(props.book).size} at the club today
              </span>
            </div>
            <p>
              <span className="golf-club-meta-unit">{members.length} members</span>
              <span>·</span>
              <span className="golf-club-meta-unit">
                {members.filter((row) => row.status === "Active").length} active
              </span>
              <span>·</span>
              <span className="golf-club-meta-unit">
                {golfMoney(members.reduce((sum, row) => sum + Math.max(0, row.balanceCents), 0))}{" "}
                owed on house accounts
              </span>
            </p>
          </div>
          <TabsList className="golf-club-tabs" aria-label="Members sections">
            {["Directory", "Memberships", "Accounts"].map((item) => (
              <TabsTrigger key={item} value={item.toLowerCase()}>
                {item}
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="golf-club-content golf-member-roster-content">
            <TabsContent value="directory">
              <Directory {...props} {...{ open, exportStatement }} />
            </TabsContent>
            <TabsContent value="memberships">
              <Memberships book={props.book} />
            </TabsContent>
            <TabsContent value="accounts">
              <Directory key="accounts" account {...props} {...{ open, exportStatement }} />
            </TabsContent>
          </div>
          {!mobile && <RosterHighlights book={props.book} href={props.href} />}
        </Tabs>
      </main>
    );
  return (
    <>
      {page}
      <GolfMemberDialog
        state={dialog}
        book={props.book}
        onChange={props.onChange}
        close={() => setDialog(null)}
        returnFocus={() =>
          opener.current?.isConnected
            ? opener.current
            : openerMemberId.current
              ? document.querySelector<HTMLElement>(
                  `[data-golf-member-action="${CSS.escape(openerMemberId.current)}"]`,
                )
              : null
        }
      />
    </>
  );
}
