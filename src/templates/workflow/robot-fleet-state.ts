import {
  createRobotFleetBook,
  type FleetRobot,
  type RobotCargo,
  type RobotFleetBook,
  type RobotMission,
  type RobotSupportRole,
} from "./robot-fleet-model.ts";

export type FleetPermission = "Edit" | "View" | "None";
export const fleetAccessRoles = [
  "Manager",
  "Dispatcher",
  "Operator",
  "Rescue",
  "Technician",
  "Loader",
] as const;
export type FleetAccessRole = (typeof fleetAccessRoles)[number];
export const fleetAccessAreas = [
  "Dashboard",
  "Robots",
  "Missions",
  "Map",
  "Maintenance",
  "Alerts",
  "Settings",
  "Team",
] as const;
export type FleetAccessArea = (typeof fleetAccessAreas)[number];
export interface FleetPart {
  id: string;
  name: string;
  sku: string;
  hubId: string;
  onHand: number;
  minimum: number;
  leadDays: number;
  unitCostCents: number;
  ordered: number;
}
export interface FleetPartDraft {
  name: string;
  sku: string;
  hubId: string;
  onHand: number | null;
  minimum: number | null;
  leadDays: number | null;
  unitCost: number | null;
}
export interface FleetWorkOrder {
  id: string;
  robotId: string;
  title: string;
  kind: "Preventive" | "Repair" | "Inspection";
  priority: "Low" | "Medium" | "High";
  technicianId: string;
  dueAt: string;
  hours: number;
  partId: string | null;
  status: "Queued" | "In progress" | "Waiting on parts" | "Completed";
}
export interface FleetSite {
  id: string;
  zoneId: string;
  kind: "Depot" | "Dark store" | "Hub";
  address: string;
}
export interface FleetIntegration {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  endpoint: string;
}
export interface FleetData {
  book: RobotFleetBook;
  parts: FleetPart[];
  workOrders: FleetWorkOrder[];
  sites: FleetSite[];
  permissions: Record<FleetAccessRole, Record<FleetAccessArea, FleetPermission>>;
  access: Record<string, FleetAccessRole>;
  integrations: FleetIntegration[];
  issueAssignments: Record<string, string>;
}
export interface FleetWorkspace {
  data: FleetData;
  undo: { data: FleetData; label: string }[];
  sequence: number;
}
export interface FleetMissionDraft {
  hubId: string;
  destination: string;
  robotId: string;
  loaderId: string;
  departureAt: string;
  units: number;
  cargo: RobotCargo;
}
export type FleetCommand =
  | { type: "robot"; id: string; action: "pause" | "resume" | "return" }
  | { type: "robot-add"; name: string; model: string; hubId: string }
  | { type: "firmware"; ids: string[] }
  | { type: "mission-save"; id?: string; draft: FleetMissionDraft }
  | { type: "mission-cancel"; id: string }
  | { type: "issue"; id: string; action: "acknowledge" | "resolve" }
  | { type: "issue-assign"; id: string; personId: string }
  | { type: "work-order-add"; draft: Omit<FleetWorkOrder, "id" | "status"> }
  | { type: "work-order-status"; id: string; status: FleetWorkOrder["status"] }
  | { type: "part-add"; draft: FleetPartDraft }
  | { type: "part-order"; id: string; quantity: number }
  | { type: "part-receive"; id: string }
  | {
      type: "site-add";
      name: string;
      kind: FleetSite["kind"];
      address: string;
      zoneId: string;
      docks: number;
    }
  | { type: "permission"; role: FleetAccessRole; area: FleetAccessArea; value: FleetPermission }
  | { type: "staff-shift"; id: string; onShift: boolean }
  | { type: "staff-role"; id: string; role: FleetAccessRole }
  | { type: "integration"; id: string; enabled: boolean; endpoint: string }
  | { type: "undo"; sequence?: number };

export function createFleetWorkspace(): FleetWorkspace {
  const book = createRobotFleetBook();
  const names = [
    "Wheel bearing",
    "Battery module",
    "Drive belt",
    "Sensor lens",
    "Brake pad",
    "Antenna",
    "Seal kit",
    "Cargo latch",
    "Motor controller",
  ];
  const parts: FleetPart[] = names.map((name, index) => ({
    id: `part-${index + 1}`,
    name,
    sku: `BL-FL-${String(index + 1).padStart(3, "0")}`,
    hubId: book.hubs[index % book.hubs.length].id,
    onHand: [0, 7, 11, 3, 18, 2, 9, 1, 4][index],
    minimum: [6, 4, 8, 4, 10, 3, 6, 3, 2][index],
    leadDays: 2 + (index % 4),
    unitCostCents: [1250, 29000, 2800, 1900, 950, 3400, 2100, 1450, 18000][index],
    ordered: 0,
  }));
  const technicians = book.staff.filter((person) => person.role === "Technician");
  const workOrders: FleetWorkOrder[] = Array.from({ length: 10 }, (_, index) => ({
    id: `work-${index + 1}`,
    robotId:
      book.robots[index === 1 ? 4 : index === 2 ? 14 : (index * 2 + 1) % book.robots.length].id,
    title: [
      "Replace drive bearing",
      "Quarterly inspection",
      "Clean perception sensors",
      "Check cargo latch",
      "Battery pack test",
    ][index % 5],
    kind: index % 3 === 0 ? "Repair" : index % 3 === 1 ? "Inspection" : "Preventive",
    priority: index < 3 ? "High" : index < 7 ? "Medium" : "Low",
    technicianId: technicians[index % technicians.length].id,
    dueAt: new Date(Date.parse(book.asOf) + (index * 6 + 2) * 3600000).toISOString(),
    hours: 1 + (index % 3),
    partId: index % 3 === 0 ? parts[index % parts.length].id : null,
    status: index === 0 || index === 9 ? "Waiting on parts" : index < 3 ? "In progress" : "Queued",
  }));
  const permissions = Object.fromEntries(
    fleetAccessRoles.map((role) => [
      role,
      Object.fromEntries(
        fleetAccessAreas.map((area) => [
          area,
          role === "Manager" || (role === "Dispatcher" && !["Settings", "Team"].includes(area))
            ? "Edit"
            : (role === "Technician" && area === "Maintenance") ||
                (role === "Operator" && ["Robots", "Missions", "Alerts"].includes(area)) ||
                (role === "Rescue" && ["Map", "Alerts"].includes(area)) ||
                (role === "Loader" && area === "Missions")
              ? "Edit"
              : ["Settings", "Team"].includes(area)
                ? "None"
                : "View",
        ]),
      ),
    ]),
  ) as FleetData["permissions"];
  const roleFor = (role: string): FleetAccessRole =>
    role === "Remote operations"
      ? "Operator"
      : role === "Field support"
        ? "Rescue"
        : role === "Technician"
          ? "Technician"
          : "Loader";
  const data: FleetData = {
    book,
    parts,
    workOrders,
    permissions,
    access: Object.fromEntries(book.staff.map((person) => [person.id, roleFor(person.role)])),
    sites: book.hubs.map((hub, index) => ({
      id: hub.id,
      zoneId: book.robots.find((robot) => robot.hubId === hub.id)?.zoneId ?? book.zones[0].id,
      kind: index % 2 ? "Dark store" : "Depot",
      address: ["18 Bay Street", "240 Civic Avenue", "66 Garden Lane", "810 Westbank Road"][index],
    })),
    integrations: [
      ["orders", "Storefront orders", "Import delivery requests from a storefront."],
      ["chat", "Team chat", "Post dispatch updates to your team."],
      ["paging", "On-call paging", "Route urgent fleet incidents to an on-call team."],
      ["imagery", "Satellite imagery", "Manage a map imagery endpoint."],
      ["webhooks", "Webhooks", "Configure delivery event notifications."],
      ["sso", "Single sign-on", "Configure your workspace identity provider."],
    ].map(([id, name, description]) => ({ id, name, description, enabled: false, endpoint: "" })),
    issueAssignments: {},
  };
  return { data, undo: [], sequence: 0 };
}

function wholeUnits(value: number | null, minimum: number): value is number {
  return value !== null && Number.isSafeInteger(value) && value >= minimum;
}

export function readFleetPartDraft(
  draft: FleetPartDraft,
): Omit<FleetPart, "id" | "ordered"> | null {
  const name = draft.name.trim();
  const sku = draft.sku.trim();
  const { hubId, onHand, minimum, leadDays, unitCost } = draft;
  if (
    !name ||
    !sku ||
    !hubId ||
    !wholeUnits(onHand, 0) ||
    !wholeUnits(minimum, 1) ||
    !wholeUnits(leadDays, 0) ||
    unitCost === null
  )
    return null;
  const unitCostCents = Math.round(unitCost * 100);
  if (!wholeUnits(unitCostCents, 1) || !Number.isSafeInteger(onHand * unitCostCents)) return null;
  return { name, sku, hubId, onHand, minimum, leadDays, unitCostCents };
}

export function validateFleetMission(
  book: RobotFleetBook,
  draft: FleetMissionDraft,
  editingId?: string,
): string | null {
  const robot = book.robots.find((row) => row.id === draft.robotId);
  if (!book.hubs.some((hub) => hub.id === draft.hubId)) return "Choose an origin site.";
  if (!draft.destination.trim()) return "Enter a destination.";
  if (!robot || robot.hubId !== draft.hubId) return "Choose a robot from the origin site.";
  if (!["idle", "on-run"].includes(robot.status)) return "This robot is unavailable for a new run.";
  if (
    !book.staff.some(
      (person) =>
        person.id === draft.loaderId &&
        person.role === "Loader" &&
        person.hubId === draft.hubId &&
        person.onShift,
    )
  )
    return "Choose an on-shift loader at the origin site.";
  const departure = Date.parse(draft.departureAt);
  if (!Number.isFinite(departure) || departure <= Date.parse(book.asOf))
    return "Departure must be after the fleet clock.";
  if (!Number.isInteger(draft.units) || draft.units < 1 || draft.units > 500)
    return "Units must be a whole number from 1 to 500.";
  if (!["Groceries", "Pharmacy", "Parcels", "Retail", "Meals"].includes(draft.cargo))
    return "Choose a cargo category.";
  const collision = book.missions.some(
    (row) =>
      row.id !== editingId &&
      row.robotId === robot.id &&
      ["scheduled", "active", "paused"].includes(row.status) &&
      departure < Date.parse(row.plannedArrivalAt) &&
      departure + 30 * 60000 > Date.parse(row.departureAt),
  );
  return collision ? "This robot has an overlapping run. Choose another departure or robot." : null;
}

export function applyFleetCommand(
  workspace: FleetWorkspace,
  command: FleetCommand,
): { workspace: FleetWorkspace; message: string; error?: string } {
  const fail = (error: string) => ({ workspace, message: error, error });
  if (command.type === "undo") {
    if (command.sequence !== undefined && command.sequence !== workspace.sequence)
      return fail("A newer action was made. Use Undo last action to review it first.");
    const previous = workspace.undo.at(-1);
    if (!previous) return fail("There is no action to undo.");
    return {
      workspace: {
        data: previous.data,
        undo: workspace.undo.slice(0, -1),
        sequence: workspace.sequence + 1,
      },
      message: `Undid ${previous.label}`,
    };
  }
  let data = workspace.data;
  let book = data.book;
  let label = "fleet change";
  const sequence = workspace.sequence + 1;
  if (command.type === "robot") {
    const robot = book.robots.find((row) => row.id === command.id);
    if (!robot) return fail("This robot no longer exists.");
    if (command.action === "pause" && robot.status !== "on-run")
      return fail("Only a robot on a run can be paused.");
    if (command.action === "resume" && robot.status !== "paused")
      return fail("Only a paused robot can resume.");
    if (command.action === "return" && !["on-run", "paused", "idle"].includes(robot.status))
      return fail("This robot cannot return in its current state.");
    const status =
      command.action === "pause" ? "paused" : command.action === "resume" ? "on-run" : "returning";
    book = {
      ...book,
      robots: book.robots.map((row) =>
        row.id === robot.id
          ? { ...row, status, speedTenthsMph: command.action === "pause" ? 0 : 32 }
          : row,
      ),
      missions: book.missions.map((row) =>
        row.robotId === robot.id && ["active", "paused"].includes(row.status)
          ? {
              ...row,
              status:
                command.action === "return"
                  ? "cancelled"
                  : command.action === "pause"
                    ? "paused"
                    : "active",
            }
          : row,
      ),
    };
    label = `${command.action === "pause" ? "Pause" : command.action === "resume" ? "Resume" : "Return"} ${robot.name}`;
  } else if (command.type === "robot-add") {
    const name = command.name.trim();
    const hub = book.hubs.find((row) => row.id === command.hubId);
    if (!name || !hub || !["Courier Mini", "Courier Plus"].includes(command.model))
      return fail("Enter a name, model and home site.");
    if (book.robots.some((row) => row.name.toLowerCase() === name.toLowerCase()))
      return fail("A robot with that name already exists.");
    const sameHub = book.robots.find((row) => row.hubId === hub.id);
    const robot: FleetRobot = {
      id: `robot-custom-${sequence}`,
      name,
      model: command.model,
      hubId: hub.id,
      zoneId:
        data.sites.find((site) => site.id === hub.id)?.zoneId ??
        sameHub?.zoneId ??
        book.zones[0].id,
      status: "idle",
      batteryBps: 10000,
      batteryHealthBps: 10000,
      signalBps: 10000,
      motorF: 78,
      speedTenthsMph: 0,
      uptimeMinutes: 0,
      firmware: "3.9.2",
      position: sameHub?.position ?? [-80.195, 25.755],
    };
    book = { ...book, robots: [...book.robots, robot] };
    label = `Add ${name}`;
  } else if (command.type === "firmware") {
    const rows = book.robots.filter((row) => command.ids.includes(row.id));
    if (
      !rows.length ||
      rows.some((row) => !["idle", "charging", "maintenance"].includes(row.status))
    )
      return fail("Firmware updates require an idle, charging or maintenance robot.");
    if (rows.every((row) => row.firmware === "3.9.2"))
      return fail("The selected robots are already up to date.");
    book = {
      ...book,
      robots: book.robots.map((row) =>
        command.ids.includes(row.id) ? { ...row, firmware: "3.9.2" } : row,
      ),
    };
    label = `Update ${rows.length} robot firmware`;
  } else if (command.type === "mission-save") {
    const existing = command.id ? book.missions.find((row) => row.id === command.id) : null;
    if (command.id && existing?.status !== "scheduled")
      return fail("Only a queued run can be edited.");
    const error = validateFleetMission(book, command.draft, command.id);
    if (error) return fail(error);
    const robot = book.robots.find((row) => row.id === command.draft.robotId)!;
    const mission: RobotMission = {
      id: command.id ?? `run-custom-${sequence}`,
      ...command.draft,
      destination: command.draft.destination.trim(),
      zoneId: robot.zoneId,
      status: "scheduled",
      valueCents: command.draft.units * 1600,
      distanceTenthsMiles: existing?.distanceTenthsMiles ?? 20,
      stops: existing?.stops ?? 4,
      completedStops: 0,
      plannedArrivalAt: new Date(Date.parse(command.draft.departureAt) + 30 * 60000).toISOString(),
      delayMinutes: 0,
    };
    book = {
      ...book,
      missions: existing
        ? book.missions.map((row) => (row.id === existing.id ? mission : row))
        : [...book.missions, mission],
    };
    label = `${existing ? "Edit" : "Queue"} ${mission.id}`;
  } else if (command.type === "mission-cancel") {
    const mission = book.missions.find((row) => row.id === command.id);
    if (mission?.status !== "scheduled") return fail("Only a queued run can be cancelled.");
    book = {
      ...book,
      missions: book.missions.map((row) =>
        row.id === command.id ? { ...row, status: "cancelled" } : row,
      ),
    };
    label = `Cancel ${mission.id}`;
  } else if (command.type === "issue") {
    const issue = book.issues.find((row) => row.id === command.id);
    if (
      !issue ||
      issue.status === "resolved" ||
      (command.action === "acknowledge" && issue.status !== "open")
    )
      return fail("This alert has already changed.");
    book = {
      ...book,
      issues: book.issues.map((row) =>
        row.id === issue.id
          ? { ...row, status: command.action === "resolve" ? "resolved" : "acknowledged" }
          : row,
      ),
    };
    label = `${command.action === "resolve" ? "Resolve" : "Acknowledge"} ${issue.id}`;
  } else if (command.type === "issue-assign") {
    const person = book.staff.find((row) => row.id === command.personId);
    if (!book.issues.some((row) => row.id === command.id) || !person || person.role === "Loader")
      return fail("Choose an alert and a team member.");
    data = {
      ...data,
      issueAssignments: { ...data.issueAssignments, [command.id]: command.personId },
    };
    const role = person.role;
    book = {
      ...book,
      issues: book.issues.map((issue) => (issue.id === command.id ? { ...issue, role } : issue)),
    };
    label = `Assign ${command.id}`;
  } else if (command.type === "work-order-add") {
    const draft = command.draft;
    if (
      !draft.title.trim() ||
      !book.robots.some((row) => row.id === draft.robotId) ||
      !book.staff.some((row) => row.id === draft.technicianId && row.role === "Technician") ||
      !Number.isFinite(Date.parse(draft.dueAt)) ||
      draft.dueAt < book.asOf ||
      !Number.isFinite(draft.hours) ||
      draft.hours <= 0 ||
      draft.hours > 24 ||
      (draft.partId && !data.parts.some((part) => part.id === draft.partId))
    )
      return fail("Complete the robot, title, technician, future due date and valid hours.");
    const part = data.parts.find((row) => row.id === draft.partId);
    data = {
      ...data,
      workOrders: [
        ...data.workOrders,
        {
          ...draft,
          title: draft.title.trim(),
          id: `work-custom-${sequence}`,
          status: part && part.onHand === 0 ? "Waiting on parts" : "Queued",
        },
      ],
    };
    label = `Create ${draft.title}`;
  } else if (command.type === "work-order-status") {
    const order = data.workOrders.find((row) => row.id === command.id);
    if (!order || order.status === "Completed" || command.status === order.status)
      return fail("This work order cannot make that change.");
    const part = data.parts.find((row) => row.id === order.partId);
    const robot = book.robots.find((row) => row.id === order.robotId);
    if (
      command.status === "In progress" &&
      robot &&
      ["on-run", "paused", "returning"].includes(robot.status)
    )
      return fail("This robot must stop its current run before entering maintenance.");
    if (command.status === "Completed" && order.status !== "In progress")
      return fail("Start this work order before completing it.");
    if (["In progress", "Completed"].includes(command.status) && part && part.onHand < 1)
      return fail("Receive the required part before starting this work order.");
    data = {
      ...data,
      workOrders: data.workOrders.map((row) =>
        row.id === order.id ? { ...row, status: command.status } : row,
      ),
      parts:
        command.status === "Completed" && part
          ? data.parts.map((row) => (row.id === part.id ? { ...row, onHand: row.onHand - 1 } : row))
          : data.parts,
    };
    if (command.status === "In progress")
      book = {
        ...book,
        robots: book.robots.map((row) =>
          row.id === order.robotId ? { ...row, status: "maintenance", speedTenthsMph: 0 } : row,
        ),
      };
    if (
      command.status === "Completed" &&
      !data.workOrders.some((row) => row.robotId === order.robotId && row.status !== "Completed")
    )
      book = {
        ...book,
        robots: book.robots.map((row) =>
          row.id === order.robotId && row.status === "maintenance"
            ? {
                ...row,
                status: book.missions.some(
                  (mission) => mission.robotId === row.id && mission.status === "paused",
                )
                  ? "paused"
                  : "idle",
              }
            : row,
        ),
      };
    label = `${command.status}: ${order.title}`;
  } else if (command.type === "part-add") {
    const part = readFleetPartDraft(command.draft);
    if (!part || !book.hubs.some((hub) => hub.id === part.hubId))
      return fail("Complete the part details and choose a stock location.");
    if (
      data.parts.some(
        (row) => row.hubId === part.hubId && row.sku.toLowerCase() === part.sku.toLowerCase(),
      )
    )
      return fail("This SKU is already stocked at the selected hub.");
    data = {
      ...data,
      parts: [{ ...part, id: `part-custom-${sequence}`, ordered: 0 }, ...data.parts],
    };
    label = `Add ${part.name}`;
  } else if (command.type === "part-order") {
    const part = data.parts.find((row) => row.id === command.id);
    if (
      !part ||
      !Number.isInteger(command.quantity) ||
      command.quantity < 1 ||
      command.quantity > 1000
    )
      return fail("Enter a whole order quantity from 1 to 1000.");
    data = {
      ...data,
      parts: data.parts.map((row) =>
        row.id === part.id ? { ...row, ordered: row.ordered + command.quantity } : row,
      ),
    };
    label = `Order ${command.quantity} ${part.name}`;
  } else if (command.type === "part-receive") {
    const part = data.parts.find((row) => row.id === command.id);
    if (!part || !part.ordered) return fail("This part has no outstanding order.");
    data = {
      ...data,
      parts: data.parts.map((row) =>
        row.id === part.id ? { ...row, onHand: row.onHand + row.ordered, ordered: 0 } : row,
      ),
      workOrders: data.workOrders.map((row) =>
        row.partId === part.id && row.status === "Waiting on parts"
          ? { ...row, status: "Queued" }
          : row,
      ),
    };
    label = `Receive ${part.name}`;
  } else if (command.type === "site-add") {
    if (
      !command.name.trim() ||
      !command.address.trim() ||
      !book.zones.some((row) => row.id === command.zoneId) ||
      !Number.isInteger(command.docks) ||
      command.docks < 1 ||
      command.docks > 100
    )
      return fail("Enter a site name, address, zone and 1–100 docks.");
    if (book.hubs.some((row) => row.name.toLowerCase() === command.name.trim().toLowerCase()))
      return fail("A site with this name already exists.");
    const id = `hub-custom-${sequence}`;
    book = {
      ...book,
      hubs: [
        ...book.hubs,
        {
          id,
          name: command.name.trim(),
          docks: command.docks,
          chargers: Math.max(1, Math.ceil(command.docks / 2)),
        },
      ],
    };
    data = {
      ...data,
      sites: [
        ...data.sites,
        { id, kind: command.kind, address: command.address.trim(), zoneId: command.zoneId },
      ],
    };
    label = `Add ${command.name.trim()}`;
  } else if (command.type === "permission") {
    if (command.role === "Manager") return fail("Manager access is always Edit.");
    data = {
      ...data,
      permissions: {
        ...data.permissions,
        [command.role]: { ...data.permissions[command.role], [command.area]: command.value },
      },
    };
    label = `Set ${command.role} ${command.area} to ${command.value}`;
  } else if (command.type === "staff-shift") {
    if (!book.staff.some((row) => row.id === command.id))
      return fail("This team member no longer exists.");
    book = {
      ...book,
      staff: book.staff.map((row) =>
        row.id === command.id ? { ...row, onShift: command.onShift } : row,
      ),
    };
    label = command.onShift ? "Start shift" : "End shift";
  } else if (command.type === "staff-role") {
    if (!book.staff.some((row) => row.id === command.id))
      return fail("This team member no longer exists.");
    data = { ...data, access: { ...data.access, [command.id]: command.role } };
    label = `Set access role to ${command.role}`;
  } else if (command.type === "integration") {
    if (!data.integrations.some((row) => row.id === command.id))
      return fail("This integration no longer exists.");
    if (command.enabled) {
      try {
        const url = new URL(command.endpoint);
        if (url.protocol !== "https:") return fail("Use a secure https endpoint.");
      } catch {
        return fail("Enter a complete https endpoint.");
      }
    }
    data = {
      ...data,
      integrations: data.integrations.map((row) =>
        row.id === command.id
          ? { ...row, enabled: command.enabled, endpoint: command.endpoint.trim() }
          : row,
      ),
    };
    label = `Save integration configuration`;
  }
  data = { ...data, book };
  return {
    workspace: {
      data,
      undo: [...workspace.undo.slice(-19), { data: workspace.data, label }],
      sequence,
    },
    message: label,
  };
}

export type RunFleetCommand = (command: FleetCommand) => boolean;
export const supportRoleForAccess: Partial<Record<FleetAccessRole, RobotSupportRole>> = {
  Operator: "Remote operations",
  Rescue: "Field support",
  Technician: "Technician",
};
