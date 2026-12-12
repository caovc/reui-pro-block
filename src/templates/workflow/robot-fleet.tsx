import { lazy, Suspense, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile } from "@/hooks/use-mobile";
import { RobotFleetDashboard } from "./robot-fleet-dashboard";
import { RobotFleetShell } from "./robot-fleet-shell";
import { RobotFleetAssistant } from "./robot-fleet-assistant";
import { answerFleetQuestion, type FleetThreads } from "./robot-fleet-assistant-model";
import {
  applyFleetCommand,
  createFleetWorkspace,
  fleetAccessRoles,
  type FleetCommand,
  type FleetWorkspace,
} from "./robot-fleet-state";
import { useRobotFleetRoute } from "./robot-fleet-route";
import { RobotFleetEmpty } from "./robot-fleet-ui";
import "./robot-fleet.css";

const Robots = lazy(() =>
  import("./robot-fleet-robots").then((module) => ({ default: module.RobotFleetRobots })),
);
const RobotDetail = lazy(() =>
  import("./robot-fleet-robots").then((module) => ({ default: module.RobotFleetRobotDetail })),
);
const Missions = lazy(() =>
  import("./robot-fleet-missions").then((module) => ({ default: module.RobotFleetMissions })),
);
const MissionDetail = lazy(() =>
  import("./robot-fleet-missions").then((module) => ({ default: module.RobotFleetMissionDetail })),
);
const FleetMap = lazy(() =>
  import("./robot-fleet-map").then((module) => ({ default: module.RobotFleetMap })),
);
const Maintenance = lazy(() =>
  import("./robot-fleet-maintenance").then((module) => ({ default: module.RobotFleetMaintenance })),
);
const Alerts = lazy(() =>
  import("./robot-fleet-alerts").then((module) => ({ default: module.RobotFleetAlerts })),
);
const Settings = lazy(() =>
  import("./robot-fleet-settings").then((module) => ({ default: module.RobotFleetSettings })),
);
const RoleDetail = lazy(() =>
  import("./robot-fleet-settings").then((module) => ({ default: module.RobotFleetRoleDetail })),
);

function FleetSignIn({ onEnter }: { onEnter: (name: string) => void }) {
  const [name, setName] = useState("Rowan Blake");
  return (
    <main className="robot-fleet-sign-in reui-reference">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim()) onEnter(name.trim());
        }}
      >
        <BrandMark />
        <h1>Welcome to Bricklane Fleet</h1>
        <p>Explore a delivery fleet with a shared local workspace.</p>
        <label>
          Your name
          <Input
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={60}
          />
        </label>
        <Button type="submit" disabled={!name.trim()}>
          Enter demo workspace
        </Button>
        <small>Demo data resets when you sign out or reload.</small>
      </form>
    </main>
  );
}

export default function RobotFleet() {
  const route = useRobotFleetRoute();
  const mobile = useIsMobile();
  const [workspace, setWorkspace] = useState(createFleetWorkspace);
  const current = useRef<FleetWorkspace>(workspace);
  const [operatorName, setOperatorName] = useState("Rowan Blake");
  const [threads, setThreads] = useState<FleetThreads>({});
  const conversationId = useRef(0);
  const { data } = workspace;
  const { book } = data;
  function run(command: FleetCommand) {
    const result = applyFleetCommand(current.current, command);
    // Keep the work order's bottom actions clear while Undo stays interactive.
    const position = mobile && route.path === "/maintenance" ? "top-center" : undefined;
    if (result.error) {
      toast.error(result.error, { position });
      return false;
    }
    current.current = result.workspace;
    setWorkspace(result.workspace);
    toast.success(result.message, {
      position,
      action:
        command.type === "undo"
          ? undefined
          : {
              label: "Undo",
              onClick: () => run({ type: "undo", sequence: result.workspace.sequence }),
            },
    });
    return true;
  }
  function reset() {
    const fresh = createFleetWorkspace();
    current.current = fresh;
    setWorkspace(fresh);
    setThreads({});
  }
  function signOut() {
    reset();
    window.location.assign(route.href("/sign-in"));
  }
  function send(text: string) {
    const answer = answerFleetQuestion(current.current.data, text);
    const userId = ++conversationId.current;
    const answerId = ++conversationId.current;
    setThreads((previous) => ({
      ...previous,
      [route.path]: [
        ...(previous[route.path] ?? []),
        { id: userId, author: "user", text },
        { ...answer, id: answerId },
      ],
    }));
  }
  function approve(id: number) {
    const entry = threads[route.path]?.find((row) => row.id === id);
    if (!entry?.proposal || entry.approved) return;
    if (run(entry.proposal.command))
      setThreads((previous) => ({
        ...previous,
        [route.path]: (previous[route.path] ?? []).map((row) =>
          row.id === id ? { ...row, approved: true } : row,
        ),
      }));
  }
  if (route.isSignIn)
    return (
      <FleetSignIn
        onEnter={(name) => {
          setOperatorName(name);
          window.location.assign(route.href("/dashboard"));
        }}
      />
    );
  let page: ReactNode;
  const shared = { book, href: route.href, run };
  const detailed = { data, href: route.href, run };
  const robotMatch = route.path.match(/^\/robots\/([^/]+)$/);
  const missionMatch = route.path.match(/^\/missions\/([^/]+)$/);
  const roleMatch = route.path.match(/^\/settings\/roles\/([^/]+)$/);
  if (route.path === "/dashboard") page = <RobotFleetDashboard book={book} href={route.href} />;
  else if (route.path === "/robots") page = <Robots {...shared} />;
  else if (robotMatch) {
    const robot = book.robots.find((row) => row.id === decodeURIComponent(robotMatch[1]));
    page = robot ? <RobotDetail {...detailed} robot={robot} /> : null;
  } else if (route.path === "/missions") page = <Missions {...shared} query={route.query} />;
  else if (missionMatch) {
    const mission = book.missions.find((row) => row.id === decodeURIComponent(missionMatch[1]));
    page = mission ? <MissionDetail {...shared} mission={mission} /> : null;
  } else if (route.path === "/map") page = <FleetMap {...shared} query={route.query} />;
  else if (route.path === "/maintenance") page = <Maintenance {...detailed} query={route.query} />;
  else if (route.path === "/alerts") page = <Alerts {...detailed} query={route.query} />;
  else if (route.path === "/settings") page = <Settings {...detailed} query={route.query} />;
  else if (roleMatch) {
    const role = fleetAccessRoles.find((name) => name.toLowerCase() === roleMatch[1]);
    page = role ? <RoleDetail {...detailed} role={role} /> : null;
  }
  const assistant = (
    <RobotFleetAssistant
      data={data}
      path={route.path}
      href={route.href}
      entries={threads[route.path] ?? []}
      onSend={send}
      onApprove={approve}
      onClear={() => setThreads((previous) => ({ ...previous, [route.path]: [] }))}
      run={run}
      canUndo={!!workspace.undo.length}
    />
  );
  return (
    <RobotFleetShell
      book={book}
      path={route.path}
      href={route.href}
      operatorName={operatorName}
      assistant={assistant}
      onSignOut={signOut}
    >
      <Suspense
        fallback={
          <div className="robot-fleet-loading">
            <Skeleton className="h-11 w-2/3 rounded-t-3xl" />
            <Skeleton className="min-h-0 flex-1 rounded-3xl" />
          </div>
        }
      >
        <div className="robot-fleet-route-view" key={`${route.path}?${route.query.toString()}`}>
          {page ?? (
            <div className="robot-fleet-not-found">
              <RobotFleetEmpty title="This fleet record could not be found">
                <a href={route.href("/dashboard")}>Return to Dashboard</a>
              </RobotFleetEmpty>
            </div>
          )}
        </div>
      </Suspense>
    </RobotFleetShell>
  );
}
