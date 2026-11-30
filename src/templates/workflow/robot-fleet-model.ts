/** Original Bricklane delivery fleet. No remote service or reference fixtures. */
export const robotFleetAsOf = "2026-11-30T15:20:00.000Z";
export type RobotStatus =
  | "on-run"
  | "idle"
  | "charging"
  | "paused"
  | "returning"
  | "fault"
  | "maintenance"
  | "offline";
export type RobotMissionStatus =
  | "scheduled"
  | "active"
  | "paused"
  | "completed"
  | "failed"
  | "cancelled";
export type RobotCargo = "Groceries" | "Pharmacy" | "Parcels" | "Retail" | "Meals";
export type RobotSupportRole = "Remote operations" | "Field support" | "Technician";
export type RobotIssueSource =
  | "Crossing blocked"
  | "Recipient unavailable"
  | "Hardware fault"
  | "Low battery"
  | "Signal loss";
export interface FleetRobot {
  id: string;
  name: string;
  model: string;
  status: RobotStatus;
  hubId: string;
  zoneId: string;
  batteryBps: number;
  batteryHealthBps: number;
  signalBps: number;
  motorF: number;
  speedTenthsMph: number;
  uptimeMinutes: number;
  firmware: string;
  position: [number, number];
}
export interface RobotMission {
  id: string;
  robotId: string;
  hubId: string;
  zoneId: string;
  loaderId: string;
  destination: string;
  status: RobotMissionStatus;
  cargo: RobotCargo;
  units: number;
  valueCents: number;
  distanceTenthsMiles: number;
  stops: number;
  completedStops: number;
  departureAt: string;
  plannedArrivalAt: string;
  actualArrivalAt?: string;
  delayMinutes: number;
}
export interface RobotHub {
  id: string;
  name: string;
  docks: number;
  chargers: number;
}
export interface RobotZone {
  id: string;
  name: string;
}
export interface RobotStaff {
  id: string;
  name: string;
  role: RobotSupportRole | "Loader";
  onShift: boolean;
  shiftMinutes: number;
  hubId: string;
}
export interface RobotIssue {
  id: string;
  source: RobotIssueSource;
  role: RobotSupportRole;
  minutes: number;
  robotId: string;
  missionId?: string;
  at: string;
  status: "open" | "acknowledged" | "resolved";
}
export interface RobotFleetBook {
  asOf: string;
  costPerRobotHourCents: number;
  robots: FleetRobot[];
  missions: RobotMission[];
  hubs: RobotHub[];
  zones: RobotZone[];
  staff: RobotStaff[];
  issues: RobotIssue[];
}

export const robotStatusLabels: Record<RobotStatus, string> = {
  "on-run": "On a run",
  idle: "Idle",
  charging: "Charging",
  paused: "Paused",
  returning: "Returning",
  fault: "Fault",
  maintenance: "Maintenance",
  offline: "Offline",
};
export const robotMissionLabels: Record<RobotMissionStatus, string> = {
  scheduled: "Scheduled",
  active: "Active",
  paused: "Paused",
  completed: "Completed",
  failed: "Failed",
  cancelled: "Cancelled",
};
const cargos: RobotCargo[] = ["Groceries", "Parcels", "Retail", "Pharmacy", "Meals"];
export const robotIssueSources: RobotIssueSource[] = [
  "Crossing blocked",
  "Recipient unavailable",
  "Hardware fault",
  "Low battery",
  "Signal loss",
];
export const robotSupportRoles: RobotSupportRole[] = [
  "Remote operations",
  "Field support",
  "Technician",
];
const dayMs = 86400000;
const isoAt = (day: string, hour: number, minute: number) =>
  new Date(Date.parse(`${day}T00:00:00.000Z`) + (hour * 60 + minute) * 60000).toISOString();
export const robotFleetDay = (value: string) => value.slice(0, 10);
export const robotFleetTime = (value: string) =>
  new Date(value).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });
export const robotFleetDate = (value: string) =>
  new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
export const robotFleetCompact = (value: number) =>
  new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value);
export const robotFleetMoney = (cents: number) => `$${robotFleetCompact(cents / 100)}`;

export function createRobotFleetBook(): RobotFleetBook {
  const hubs: RobotHub[] = [
    { id: "harbor", name: "Harbor Exchange", docks: 8, chargers: 6 },
    { id: "civic", name: "Civic Market", docks: 10, chargers: 6 },
    { id: "garden", name: "Garden Depot", docks: 8, chargers: 5 },
    { id: "west", name: "Westbank Hub", docks: 6, chargers: 4 },
  ];
  const zones: RobotZone[] = [
    { id: "central", name: "Central" },
    { id: "harbor", name: "Harbor" },
    { id: "garden", name: "Garden" },
    { id: "riverside", name: "Riverside" },
    { id: "west", name: "Westbank" },
  ];
  const names = [
    "Cairn",
    "Linden",
    "Plover",
    "Cove",
    "Finch",
    "Elm",
    "Tern",
    "Reed",
    "Aster",
    "Wren",
    "Moss",
    "Vale",
    "Pine",
    "Lark",
    "Birch",
    "Rook",
    "Dune",
    "Cedar",
  ];
  const statuses: RobotStatus[] = [
    "on-run",
    "fault",
    "on-run",
    "charging",
    "maintenance",
    "on-run",
    "idle",
    "paused",
    "on-run",
    "offline",
    "on-run",
    "charging",
    "idle",
    "on-run",
    "maintenance",
    "on-run",
    "idle",
    "on-run",
  ];
  const robots: FleetRobot[] = names.map((name, index) => ({
    id: `robot-${index + 1}`,
    name: `${name} ${String(index + 1).padStart(2, "0")}`,
    model: index % 3 === 0 ? "Courier Plus" : "Courier Mini",
    status: statuses[index],
    hubId: hubs[index % hubs.length].id,
    zoneId: zones[index % zones.length].id,
    batteryBps: [
      6700, 5300, 8400, 2600, 10000, 5900, 9100, 4700, 7200, 1600, 7600, 3800, 9400, 5600, 10000,
      6800, 8800, 6200,
    ][index],
    batteryHealthBps: 7300 + ((index * 211) % 2400),
    signalBps: 6900 + ((index * 317) % 3000),
    motorF: index === 1 ? 168 : 79 + ((index * 7) % 42),
    speedTenthsMph: statuses[index] === "on-run" ? 30 + (index % 14) : 0,
    uptimeMinutes: 790 + ((index * 19) % 230),
    firmware: index % 5 === 0 || index === 12 ? "3.8.0" : "3.9.2",
    position: [-80.195 + (index % 5) * 0.003, 25.755 + Math.floor(index / 5) * 0.005],
  }));
  const staff: RobotStaff[] = [
    ["Ari Bennett", "Remote operations"],
    ["Nora Ellis", "Remote operations"],
    ["Sage Patel", "Field support"],
    ["Eli Brooks", "Field support"],
    ["Robin Chen", "Technician"],
    ["Jo Rivera", "Technician"],
    ["Mina Park", "Loader"],
    ["Kit Morgan", "Loader"],
    ["Remy Hart", "Loader"],
    ["Jules Stone", "Loader"],
  ].map(([name, role], index) => ({
    id: `operator-${index + 1}`,
    name,
    role: role as RobotStaff["role"],
    onShift: index !== 3,
    shiftMinutes: index < 6 ? 240 : 480,
    hubId: hubs[index % hubs.length].id,
  }));
  const loaders = staff.filter((person) => person.role === "Loader");
  const loaderFor = (hubId: string) => loaders.find((person) => person.hubId === hubId)!.id;
  const addresses = [
    "410 Bayfront Walk",
    "86 Palm Avenue",
    "235 Civic Square",
    "720 Garden Lane",
    "18 Harbor Way",
    "541 Riverside Drive",
    "92 Westbank Road",
    "305 Market Street",
  ];
  const missions: RobotMission[] = [];
  const today = robotFleetDay(robotFleetAsOf);
  for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
    const day = new Date(Date.parse(`${today}T00:00:00.000Z`) - daysAgo * dayMs)
      .toISOString()
      .slice(0, 10);
    const count = daysAgo === 0 ? 42 : 39 + ((daysAgo * 11) % 25);
    for (let index = 0; index < count; index++) {
      const robot = robots[(index + daysAgo) % robots.length];
      const delay = (index + daysAgo) % 6 === 0 ? 3 + ((index * 3) % 13) : 0;
      const failed = (index + daysAgo * 3) % 31 === 0;
      const departureAt = isoAt(
        day,
        7 + Math.floor(index / (daysAgo === 0 ? 6 : 5)),
        (index % 5) * 10,
      );
      const duration = 18 + ((index * 7) % 26);
      const plannedArrivalAt = new Date(Date.parse(departureAt) + duration * 60000).toISOString();
      missions.push({
        id: `run-${3000 + missions.length + 1}`,
        robotId: robot.id,
        hubId: robot.hubId,
        zoneId: robot.zoneId,
        loaderId: loaderFor(robot.hubId),
        destination: addresses[(index + daysAgo) % addresses.length],
        status: failed ? "failed" : "completed",
        cargo: cargos[index % cargos.length],
        units: 3 + ((index * 5) % 18),
        valueCents: 3900 + ((index * 2317) % 39000),
        distanceTenthsMiles: 13 + ((index * 7) % 30),
        stops: 3 + (index % 5),
        completedStops: failed ? 1 : 3 + (index % 5),
        departureAt,
        plannedArrivalAt,
        actualArrivalAt: new Date(Date.parse(plannedArrivalAt) + delay * 60000).toISOString(),
        delayMinutes: delay,
      });
    }
  }
  for (const [index, robot] of robots
    .filter((robot) => ["on-run", "paused", "fault"].includes(robot.status))
    .entries()) {
    const departureAt = isoAt(today, 14, 42 + index * 2);
    missions.push({
      id: `run-live-${index + 1}`,
      robotId: robot.id,
      hubId: robot.hubId,
      zoneId: robot.zoneId,
      loaderId: loaderFor(robot.hubId),
      destination: addresses[index % addresses.length],
      status: robot.status === "paused" || robot.status === "fault" ? "paused" : "active",
      cargo: cargos[index % cargos.length],
      units: 5 + index,
      valueCents: 8500 + index * 2700,
      distanceTenthsMiles: 16 + index * 2,
      stops: 4 + (index % 4),
      completedStops: 2 + (index % 2),
      departureAt,
      plannedArrivalAt: new Date(Date.parse(departureAt) + (34 + index * 2) * 60000).toISOString(),
      delayMinutes: index % 3 === 0 ? 4 + index : 0,
    });
  }
  const dispatchable = robots.filter(
    (robot) => robot.status === "idle" || robot.status === "on-run",
  );
  for (let index = 0; index < 16; index++) {
    const robot = dispatchable[index % dispatchable.length];
    const day =
      index < 12
        ? today
        : new Date(Date.parse(`${today}T00:00:00.000Z`) + dayMs).toISOString().slice(0, 10);
    const departureAt = isoAt(
      day,
      index < 12 ? 15 + Math.floor(index / 3) : 8 + (index % 3),
      30 + (index % 3) * 10,
    );
    missions.push({
      id: `run-queued-${index + 1}`,
      robotId: robot.id,
      hubId: robot.hubId,
      zoneId: robot.zoneId,
      loaderId: loaderFor(robot.hubId),
      destination: addresses[(index + 3) % addresses.length],
      status: "scheduled",
      cargo: cargos[index % cargos.length],
      units: 4 + (index % 13),
      valueCents: 6400 + index * 1100,
      distanceTenthsMiles: 14 + (index % 21),
      stops: 3 + (index % 5),
      completedStops: 0,
      departureAt,
      plannedArrivalAt: new Date(Date.parse(departureAt) + (21 + index * 2) * 60000).toISOString(),
      delayMinutes: 0,
    });
  }
  const issues: RobotIssue[] = Array.from({ length: 31 }, (_, index) => {
    const robot = robots[index % robots.length];
    const at = isoAt(today, 8 + Math.floor(index / 5), (index % 5) * 10);
    const mission = missions
      .filter((row) => row.robotId === robot.id && row.departureAt <= at)
      .sort((left, right) => right.departureAt.localeCompare(left.departureAt))[0];
    return {
      id: `issue-${index + 1}`,
      source: robotIssueSources[(index * 3 + Math.floor(index / 4)) % robotIssueSources.length],
      role: robotSupportRoles[index % robotSupportRoles.length],
      minutes: 18 + ((index * 17) % 112),
      robotId: robot.id,
      missionId: mission?.id,
      at,
      status: index < 5 ? "open" : index < 9 ? "acknowledged" : "resolved",
    };
  });
  return {
    asOf: robotFleetAsOf,
    costPerRobotHourCents: 2800,
    robots,
    missions,
    hubs,
    zones,
    staff,
    issues,
  };
}

export function robotMissionsToday(book: RobotFleetBook) {
  return book.missions.filter(
    (mission) =>
      mission.status !== "cancelled" &&
      robotFleetDay(mission.departureAt) === robotFleetDay(book.asOf),
  );
}
export function readRobotDashboard(book: RobotFleetBook) {
  const today = robotMissionsToday(book);
  const complete = today.filter((mission) => mission.status === "completed");
  const active = today.filter((mission) => ["active", "paused"].includes(mission.status));
  const statuses = Object.fromEntries(
    Object.keys(robotStatusLabels).map((status) => [
      status,
      book.robots.filter((robot) => robot.status === status).length,
    ]),
  ) as Record<RobotStatus, number>;
  return {
    statuses,
    today,
    complete,
    active,
    uptimeHours: book.robots.length
      ? book.robots.reduce((sum, robot) => sum + robot.uptimeMinutes, 0) / book.robots.length / 60
      : 0,
    averageDelay: complete.length
      ? complete.reduce((sum, mission) => sum + mission.delayMinutes, 0) / complete.length
      : 0,
    averageBattery: book.robots.length
      ? book.robots.reduce((sum, robot) => sum + robot.batteryBps, 0) / book.robots.length / 100
      : 0,
    lowBattery: book.robots.filter((robot) => robot.batteryBps < 4000).length,
    averageBatteryHealth: book.robots.length
      ? book.robots.reduce((sum, robot) => sum + robot.batteryHealthBps, 0) /
        book.robots.length /
        100
      : 0,
    packsDueForSwap: book.robots.filter((robot) => robot.batteryHealthBps < 8000).length,
    pending: today.filter((mission) => mission.status === "scheduled"),
  };
}

export function robotPerformance(book: RobotFleetBook, range: "Week" | "Month") {
  const count = range === "Week" ? 7 : 30;
  const today = Date.parse(`${robotFleetDay(book.asOf)}T00:00:00.000Z`);
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(today - (count - index - 2) * dayMs).toISOString();
    const missions = book.missions.filter(
      (mission) =>
        mission.status !== "cancelled" &&
        robotFleetDay(mission.departureAt) === robotFleetDay(date),
    );
    return {
      date,
      label: new Date(date).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
      onTime: missions.filter(
        (mission) =>
          mission.status !== "failed" &&
          mission.status !== "scheduled" &&
          mission.delayMinutes === 0,
      ).length,
      late: missions.filter((mission) => mission.status !== "failed" && mission.delayMinutes > 0)
        .length,
      failed: missions.filter((mission) => mission.status === "failed").length,
      planned: missions.filter((mission) => mission.status === "scheduled").length,
      forecast: robotFleetDay(date) > robotFleetDay(book.asOf),
    };
  });
}

export function robotHourly(book: RobotFleetBook) {
  const missions = robotMissionsToday(book);
  const currentHour = new Date(book.asOf).getUTCHours();
  return Array.from({ length: 12 }, (_, index) => {
    const hour = index + 7;
    return {
      hour,
      label: `${hour > 12 ? hour - 12 : hour} ${hour < 12 ? "AM" : "PM"}`,
      done: missions.filter(
        (mission) =>
          new Date(mission.departureAt).getUTCHours() === hour && mission.status !== "scheduled",
      ).length,
      planned: missions.filter(
        (mission) =>
          new Date(mission.departureAt).getUTCHours() === hour && mission.status === "scheduled",
      ).length,
      current: hour === currentHour,
    };
  });
}

export function robotZoneMetrics(book: RobotFleetBook) {
  return book.zones.map((zone) => {
    const missions = robotMissionsToday(book).filter((mission) => mission.zoneId === zone.id);
    const delivered = missions.filter((mission) => mission.status === "completed");
    return {
      ...zone,
      active: missions.filter((mission) => ["active", "paused"].includes(mission.status)).length,
      total: missions.length,
      onTime: delivered.length
        ? Math.round(
            (delivered.filter((mission) => mission.delayMinutes === 0).length / delivered.length) *
              100,
          )
        : null,
    };
  });
}

export function robotInsightMetrics(book: RobotFleetBook) {
  const issues = book.issues.filter(
    (issue) => robotFleetDay(issue.at) === robotFleetDay(book.asOf),
  );
  const sources = robotIssueSources.map((name) => ({
    name,
    count: issues.filter((issue) => issue.source === name).length,
  }));
  const roles = robotSupportRoles.map((name) => {
    const assigned = issues.filter((issue) => issue.role === name);
    const people = book.staff.filter((person) => person.role === name && person.onShift);
    const neededMinutes = assigned.reduce((sum, issue) => sum + issue.minutes, 0);
    const availableMinutes = people.reduce((sum, person) => sum + person.shiftMinutes, 0);
    return {
      name,
      count: assigned.length,
      neededMinutes,
      availableMinutes,
      shortMinutes: Math.max(0, neededMinutes - availableMinutes),
      spareMinutes: Math.max(0, availableMinutes - neededMinutes),
    };
  });
  return {
    issues,
    sources,
    roles,
    lostMinutes: issues.reduce((sum, issue) => sum + issue.minutes, 0),
    links: robotIssueSources.flatMap((source) =>
      robotSupportRoles.map((role) => ({
        source,
        role,
        count: issues.filter((issue) => issue.source === source && issue.role === role).length,
      })),
    ),
  };
}
