import { useState } from "react";
import { Bot, Check, Clock, ShieldAlert, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { robotFleetDate, robotFleetTime } from "./robot-fleet-model";
import { type FleetData, type RunFleetCommand } from "./robot-fleet-state";
import {
  RobotFleetEmpty,
  RobotFleetLink,
  RobotFleetMetric,
  RobotFleetPage,
  RobotFleetPanel,
  RobotFleetSelect,
  type RobotHref,
} from "./robot-fleet-ui";
import "./robot-fleet-alerts.css";

export function RobotFleetAlerts({
  data,
  href,
  run,
  query,
}: {
  data: FleetData;
  href: RobotHref;
  run: RunFleetCommand;
  query: URLSearchParams;
}) {
  const [tab, setTab] = useState("Open");
  const status = tab.toLowerCase();
  const rows = data.book.issues.filter((issue) => issue.status === status);
  const open = data.book.issues.filter((issue) => issue.status === "open");
  return (
    <RobotFleetPage
      title="Alerts"
      tab={tab}
      tabs={["Open", "Acknowledged", "Resolved"]}
      onTabChange={setTab}
    >
      <div className="robot-fleet-metrics">
        <RobotFleetMetric
          label="Open alerts"
          value={open.length}
          icon={<ShieldAlert />}
          href={href("/alerts")}
          tone="yellow"
          trend={open.map((issue) => issue.minutes)}
        />
        <RobotFleetMetric
          label="Hardware faults"
          value={open.filter((issue) => issue.source === "Hardware fault").length}
          icon={<TriangleAlert />}
          href={href("/alerts")}
          tone="pink"
          trend={open.map((issue) => (issue.source === "Hardware fault" ? 1 : 0))}
        />
        <RobotFleetMetric
          label="Acknowledged"
          value={data.book.issues.filter((issue) => issue.status === "acknowledged").length}
          icon={<Clock />}
          href={href("/alerts")}
          trend={data.book.issues
            .slice(0, 8)
            .map((issue) => (issue.status === "acknowledged" ? 1 : 0))}
        />
        <RobotFleetMetric
          label="Resolved"
          value={data.book.issues.filter((issue) => issue.status === "resolved").length}
          icon={<Check />}
          href={href("/alerts")}
          trend={data.book.issues.slice(0, 8).map((issue) => (issue.status === "resolved" ? 1 : 0))}
        />
      </div>
      <RobotFleetPanel title={`${tab} alerts · ${rows.length}`}>
        <div className="robot-fleet-alert-list">
          {rows.map((issue) => {
            const robot = data.book.robots.find((row) => row.id === issue.robotId)!;
            return (
              <article key={issue.id} data-highlight={query.get("issue") === issue.id}>
                <div className="robot-fleet-alert-icon">
                  <TriangleAlert />
                </div>
                <div className="robot-fleet-alert-content">
                  <div>
                    <h3>{issue.source}</h3>
                    <small>
                      {robotFleetDate(issue.at)} · {robotFleetTime(issue.at)} UTC
                    </small>
                  </div>
                  <p>
                    {issue.role} · {issue.minutes} minutes affected · {issue.id}
                  </p>
                  <div className="robot-fleet-alert-links">
                    <RobotFleetLink href={href(`/robots/${robot.id}`)}>
                      <Bot />
                      {robot.name}
                    </RobotFleetLink>
                    {issue.missionId && (
                      <RobotFleetLink href={href(`/missions/${issue.missionId}`)}>
                        {issue.missionId}
                      </RobotFleetLink>
                    )}
                  </div>
                  {issue.status !== "resolved" && (
                    <RobotFleetSelect
                      label={`Assign ${issue.id}`}
                      value={data.issueAssignments[issue.id] ?? "unassigned"}
                      options={[
                        { value: "unassigned", label: "Unassigned" },
                        ...data.book.staff
                          .filter((person) => person.role !== "Loader")
                          .map((person) => ({
                            value: person.id,
                            label: `${person.name} · ${person.role}`,
                          })),
                      ]}
                      onChange={(personId) =>
                        personId !== "unassigned" &&
                        run({ type: "issue-assign", id: issue.id, personId })
                      }
                    />
                  )}
                </div>
                <div className="robot-fleet-actions">
                  {issue.status === "open" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => run({ type: "issue", id: issue.id, action: "acknowledge" })}
                    >
                      Acknowledge
                    </Button>
                  )}
                  {issue.status !== "resolved" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => run({ type: "issue", id: issue.id, action: "resolve" })}
                    >
                      Resolve
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        {!rows.length && <RobotFleetEmpty title={`No ${tab.toLowerCase()} alerts`} />}
      </RobotFleetPanel>
    </RobotFleetPage>
  );
}
