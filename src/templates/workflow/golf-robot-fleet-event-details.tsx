import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { DomainRecordGrid } from "@/blocks/data/grid-advanced-model-grid";
import { readGolfClubMembers } from "./golf-robot-fleet-club-model";
import {
  golfDateLabel,
  golfEventEntryState,
  golfMoney,
  type GolfEvent,
} from "./golf-robot-fleet-admin-model";
import { GolfAdminButton, GolfAdminFrame, GolfAdminPanel } from "./golf-robot-fleet-admin-ui";
import { golfTime, type GolfBook } from "./golf-robot-fleet-model";

export function GolfEventDetails({
  event,
  book,
  href,
  onEdit,
}: {
  event: GolfEvent;
  book: GolfBook;
  href: (path: string) => string;
  onEdit: (button: HTMLButtonElement) => void;
}) {
  const [tab, setTab] = useState("Field");
  const members = new Map(readGolfClubMembers(book).map((member) => [member.id, member.name]));
  const players = event.entries.map((entry, index) => ({
    ...entry,
    number: index + 1,
    name: members.get(entry.memberId) ?? "Former member",
  }));
  const groups = new Map<number, string[]>();
  for (const player of players) {
    const group = groups.get(player.group);
    if (group) group.push(player.name);
    else groups.set(player.group, [player.name]);
  }
  const teeTimes = Array.from(groups, ([group, names]) => ({
    group,
    names,
    minute: event.start === "Shotgun" ? event.firstTee : event.firstTee + group * event.interval,
  })).sort((a, b) => a.group - b.group);
  const unpaid = event.feeCents ? players.filter((player) => !player.paid).length : 0;
  const details = [
    ["Format", event.format],
    ["Day", golfDateLabel(event.date)],
    [
      "Holes",
      event.holes === 18 ? "All 18 holes" : event.firstHole === 10 ? "Back nine" : "Front nine",
    ],
    ["Tees", event.tees],
    ["Start", event.start],
    ["First tee time", golfTime(event.firstTee)],
    ...(event.start === "Tee times" ? [["Tee interval", `${event.interval} minutes`]] : []),
    ["Entry fee", golfMoney(event.feeCents)],
    ["Entries", golfEventEntryState(event)],
  ];
  return (
    <GolfAdminFrame
      title={event.name}
      summary={
        <a className="golf-admin-link" href={href("/events")}>
          <ArrowLeft aria-hidden="true" /> Back to events
        </a>
      }
      tabs={["Field", "Tee times", "Details"]}
      tab={tab}
      onTabChange={setTab}
    >
      <div className="golf-admin-primary-scroll golf-admin-event-detail">
        {tab === "Field" ? (
          <GolfAdminPanel
            title="Field"
            actions={<span className="golf-admin-muted">{players.length} players</span>}
            footer={`${players.length} of ${event.capacity} places · ${unpaid} still to pay`}
          >
            {players.length ? (
              <DomainRecordGrid
                data={players}
                getRowId={(player) => player.id}
                className="golf-admin-grid"
                scrollArea="horizontal"
                fields={[
                  { id: "number", title: "#", size: 52, value: (player) => player.number },
                  {
                    id: "player",
                    title: "Player",
                    size: 210,
                    value: (player) => player.name,
                    render: (player) =>
                      members.has(player.memberId) ? (
                        <a className="golf-admin-link" href={href(`/members/${player.memberId}`)}>
                          {player.name}
                        </a>
                      ) : (
                        player.name
                      ),
                  },
                  {
                    id: "index",
                    title: "Index",
                    size: 76,
                    value: (player) => player.handicap.toFixed(1),
                  },
                  {
                    id: "plays",
                    title: "Plays",
                    size: 76,
                    value: (player) => player.playingHandicap,
                  },
                  {
                    id: "fee",
                    title: "Fee",
                    size: 100,
                    value: (player) =>
                      !event.feeCents
                        ? "No fee"
                        : player.paid
                          ? "Paid"
                          : `${golfMoney(event.feeCents)} due`,
                  },
                ]}
              />
            ) : (
              <p className="golf-admin-event-description">No players entered yet.</p>
            )}
          </GolfAdminPanel>
        ) : tab === "Tee times" ? (
          <GolfAdminPanel
            title="Tee times"
            actions={<span className="golf-admin-muted">{event.start}</span>}
          >
            {teeTimes.length ? (
              <DomainRecordGrid
                data={teeTimes}
                getRowId={(row) => String(row.group)}
                className="golf-admin-grid"
                scrollArea="horizontal"
                fields={[
                  { id: "group", title: "Group", size: 72, value: (row) => row.group + 1 },
                  {
                    id: "time",
                    title: "Start time",
                    size: 110,
                    value: (row) => golfTime(row.minute),
                  },
                  {
                    id: "players",
                    title: "Players",
                    size: 340,
                    className: "golf-admin-tee-players",
                    value: (row) => row.names.join(", "),
                  },
                ]}
              />
            ) : (
              <p className="golf-admin-event-description">Groups appear when players enter.</p>
            )}
          </GolfAdminPanel>
        ) : (
          <GolfAdminPanel
            title="Details"
            actions={
              <GolfAdminButton onClick={(e) => onEdit(e.currentTarget)}>Edit event</GolfAdminButton>
            }
          >
            <dl className="golf-admin-event-facts">
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </GolfAdminPanel>
        )}
      </div>
    </GolfAdminFrame>
  );
}
