import type { GolfClubBook } from "./golf-robot-fleet-club-model.ts";
import type { GolfAdminBook } from "./golf-robot-fleet-admin-model.ts";
import type { GolfOperationsBook } from "./golf-robot-fleet-operations-model.ts";
import { chargeGolfHouseAccount } from "./golf-robot-fleet-club-model.ts";

import { golfNowMinute, golfMembers } from "./golf-robot-fleet-seed.ts";
export { golfAsOf, golfNowMinute, golfClubName, golfMembers } from "./golf-robot-fleet-seed.ts";
export type GolfGroup = "Service" | "Caddies" | "Grounds";
export type GolfRobotStatus = "Working" | "Ready" | "Charging" | "Down";
export type GolfRequestStatus = "New" | "Preparing" | "On the way" | "Delivered" | "Cancelled";
export interface GolfHole {
  id: number;
  par: number;
  pace: number;
  groups: number;
  x: number;
  y: number;
  ranger: boolean;
  condition: "Open" | "Ground under repair" | "Closed";
}
export interface GolfRobot {
  id: string;
  name: string;
  kind: string;
  group: GolfGroup;
  status: GolfRobotStatus;
  battery: number;
  hole: number;
  bay: number | null;
  task: string;
}
export interface GolfRequest {
  id: string;
  member: string;
  destination: string;
  hole: number;
  source: string;
  items: string;
  menuItemId?: string;
  category: "Drinks" | "Food" | "Comfort" | "Golf gear" | "Bags";
  amountCents: number;
  status: GolfRequestStatus;
  placed: number;
  due: number;
  lateMinutes: number;
  robotId: string | null;
  alcohol: boolean;
  idChecked: boolean;
  accepted: boolean;
  handedOver: boolean;
  deliveredMinute: number | null;
}
export interface GolfTeeTime {
  id: string;
  minute: number;
  member: string;
  players: number;
  caddies: number;
  holes: 9 | 18;
  status: "Booked" | "Checked in" | "On the tee" | "On course" | "Available";
}
export interface GolfBook {
  version: 1;
  holes: GolfHole[];
  robots: GolfRobot[];
  requests: GolfRequest[];
  teeTimes: GolfTeeTime[];
  shopSales: { id: string; minute: number; amountCents: number; member: string }[];
  technicianSent: boolean;
  club?: GolfClubBook;
  admin?: GolfAdminBook;
  operations?: GolfOperationsBook;
}
export const golfTime = (minute: number) => {
  const hours = Math.floor(minute / 60);
  return `${hours % 12 || 12}:${String(minute % 60).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;
};
export const golfDocks = [
  { id: "robot-barn", name: "Robot barn", start: 0, capacity: 6, label: "Bay" },
  { id: "caddie-shed", name: "Caddie shed", start: 6, capacity: 12, label: "Point" },
  { id: "grounds-barn", name: "Grounds barn", start: 18, capacity: 6, label: "Bay" },
  { id: "clubhouse-dock", name: "Clubhouse dock", start: 24, capacity: 2, label: "Dock" },
] as const;
export function golfRobotDepartment(robot: GolfRobot) {
  if (robot.group !== "Grounds") return robot.group;
  return ["Tennis ball collector", "Pool cleaner", "Clubhouse cleaner", "Night patrol"].includes(
    robot.kind,
  )
    ? "Facility"
    : "Grounds";
}
export function golfRobotDock(robot: GolfRobot) {
  if (robot.group === "Caddies") return golfDocks[1];
  if (golfRobotDepartment(robot) === "Grounds") return golfDocks[2];
  if (
    robot.kind === "Clubhouse cleaner" ||
    robot.kind === "Pool cleaner" ||
    robot.kind === "Tennis ball collector"
  )
    return golfDocks[3];
  return golfDocks[0];
}
export function golfRobotLocation(robot: GolfRobot) {
  const dock = golfRobotDock(robot);
  return robot.bay !== null
    ? `${dock.name}, ${dock.label.toLowerCase()} ${robot.bay - dock.start}`
    : `Hole ${robot.hole}`;
}
/** Bay IDs are globally unique; each dock renders its own local bay number. */
export function normalizeGolfDocks(book: GolfBook): GolfBook {
  const invalid = book.robots.some((robot) => {
    const dock = golfRobotDock(robot);
    return (
      robot.bay !== null && (robot.bay <= dock.start || robot.bay > dock.start + dock.capacity)
    );
  });
  if (!invalid) return book;
  const occupied = new Set<number>();
  return {
    ...book,
    robots: book.robots.map((robot) => {
      if (robot.bay === null) return robot;
      const dock = golfRobotDock(robot);
      const bay =
        Array.from({ length: dock.capacity }, (_, i) => dock.start + i + 1).find(
          (value) => !occupied.has(value),
        ) ?? null;
      if (bay !== null) occupied.add(bay);
      return {
        ...robot,
        bay,
        task:
          robot.status === "Charging" ? `Charging at the ${dock.name.toLowerCase()}` : robot.task,
      };
    }),
  };
}
const greenPositions = [
  [13, 28],
  [7, 12],
  [37, 7],
  [47, 18],
  [72, 7],
  [91, 12],
  [93, 25],
  [94, 39],
  [88, 52],
  [83, 67],
  [67, 69],
  [55, 79],
  [49, 94],
  [22, 82],
  [7, 78],
  [8, 45],
  [34, 50],
  [63, 35],
];
const robotTypes: [string, GolfGroup, string[]][] = [
  ["Beverage cart", "Service", ["Cedar", "Brook", "Spritz", "Cove", "Citrus", "Fern"]],
  ["Food runner", "Service", ["Saffron", "Briar", "Olive", "Juniper"]],
  ["Pool and court runner", "Service", ["Ripple", "Dew", "Shade"]],
  ["Pro shop runner", "Service", ["Loft", "Teeleaf"]],
  ["Bag shuttle", "Service", ["Carry", "Haven"]],
  [
    "Caddie",
    "Caddies",
    Array.from({ length: 22 }, (_, i) => `Caddie ${String(i + 1).padStart(2, "0")}`),
  ],
  ["Fairway mower", "Grounds", ["Meadow", "Stripeleaf", "Prairie"]],
  ["Greens mower", "Grounds", ["Moss", "Clover"]],
  ["Bunker rake", "Grounds", ["Pebble", "Dunelet"]],
  ["Range picker", "Grounds", ["Gather"]],
  ["Sprayer", "Grounds", ["Drizzle"]],
  ["Tennis ball collector", "Grounds", ["Lobster", "Bounce"]],
  ["Pool cleaner", "Grounds", ["Azure"]],
  ["Clubhouse cleaner", "Grounds", ["Shine", "Buff"]],
  ["Night patrol", "Grounds", ["Lumen"]],
];
type RequestSeed = [
  number,
  string,
  string,
  GolfRequest["category"],
  number,
  GolfRequestStatus,
  number,
  number,
  number,
  boolean?,
];
const requestSeeds: RequestSeed[] = [
  [7, "Halfway lodge", "2 Citrus lager, 1 Still water", "Drinks", 1600, "New", 19, 31, 0, true],
  [13, "Club kitchen", "1 Garden sandwich, 1 Iced tea", "Food", 2350, "New", 18, 38, 0],
  [4, "Pool terrace", "4 Towels, 1 Mineral sunscreen", "Comfort", 1200, "New", 17, 29, 0],
  [15, "Club bar", "2 Spiced tomato cocktails", "Drinks", 2400, "Preparing", 10, 22, 3, true],
  [
    14,
    "Halfway lodge",
    "2 Electrolyte drinks, 2 Still water",
    "Drinks",
    1800,
    "On the way",
    4,
    16,
    4,
  ],
  [6, "Club bar", "3 Cedar ale", "Drinks", 2100, "On the way", 8, 20, 2, true],
  [10, "Club kitchen", "2 Halloumi burgers, 2 Fries", "Food", 4200, "Preparing", 6, 26, 0],
  [3, "Pool terrace", "2 Lemonade, 2 Sparkling water", "Drinks", 1400, "Preparing", 13, 25, 0],
  [4, "Pro shop", "1 Tour ball sleeve, 1 Medium glove", "Golf gear", 3100, "Preparing", 11, 26, 0],
  [18, "Bag room", "4 Bag pickup", "Bags", 0, "On the way", 5, 22, 0],
  [11, "Halfway lodge", "1 Chickpea wrap, 1 Cola", "Food", 1950, "On the way", 2, 22, 0],
  [9, "Pool terrace", "1 Ice bucket, 2 Towels", "Comfort", 600, "On the way", 9, 21, 0],
  [12, "Pro shop", "2 Large range baskets", "Golf gear", 2600, "On the way", 7, 22, 0],
  [8, "Halfway lodge", "2 Still water", "Drinks", 600, "Delivered", -2, 10, 0],
  [5, "Pool terrace", "2 Fresh lemonade", "Drinks", 1000, "Delivered", -9, 11, 0],
  [3, "Halfway lodge", "1 Citrus lager", "Drinks", 700, "Cancelled", -11, 1, 0, true],
];

export function createGolfBook(): GolfBook {
  const holes = greenPositions.map(([x, y], i): GolfHole => ({
    id: i + 1,
    par: [4, 5, 3, 4, 4, 3, 4, 4, 4, 4, 5, 3, 5, 4, 3, 4, 3, 5][i],
    pace: [0, 0, 2, 0, 3, 4, 2, 6, 5, 4, 6, 9, 12, 14, 11, 8, 6, 3][i],
    groups: i % 2 ? 1 : 2,
    x,
    y,
    ranger: false,
    condition: i === 13 ? "Ground under repair" : "Open",
  }));
  let robotIndex = 0;
  const charging = new Set([
    "Fern",
    "Shade",
    "Caddie 20",
    "Caddie 21",
    "Stripeleaf",
    "Prairie",
    "Clover",
    "Buff",
    "Lumen",
  ]);
  const ready = new Set([
    "Citrus",
    "Saffron",
    "Loft",
    "Haven",
    "Caddie 18",
    "Caddie 19",
    "Moss",
    "Drizzle",
    "Bounce",
    "Azure",
  ]);
  const robots = robotTypes.flatMap(([kind, group, names]) =>
    names.map((name): GolfRobot => {
      const id = `golf-robot-${++robotIndex}`;
      const down = name === "Dunelet" || name === "Caddie 22";
      const status: GolfRobotStatus = down
        ? "Down"
        : charging.has(name)
          ? "Charging"
          : ready.has(name)
            ? "Ready"
            : "Working";
      return {
        id,
        name,
        kind,
        group,
        status,
        battery: ["Moss", "Drizzle"].includes(name)
          ? 100
          : down
            ? 48
            : 44 + ((robotIndex * 13) % 55),
        hole: name === "Dunelet" || name === "Brook" ? 14 : ((robotIndex * 5) % 18) + 1,
        bay: null,
        task: down
          ? name === "Dunelet"
            ? "Track inspection required"
            : "Left wheel motor fault"
          : status === "Working"
            ? `${group === "Caddies" ? "Following a group" : "On assigned rounds"}`
            : status === "Charging"
              ? "Charging at the robot barn"
              : "Ready for a new assignment",
      };
    }),
  );
  const occupied = new Set<number>();
  for (const robot of robots) {
    if (
      robot.status !== "Charging" &&
      !["Caddie 18", "Caddie 19", "Moss", "Drizzle"].includes(robot.name)
    )
      continue;
    const dock = golfRobotDock(robot);
    robot.bay =
      Array.from({ length: dock.capacity }, (_, index) => dock.start + index + 1).find(
        (bay) => !occupied.has(bay),
      ) ?? null;
    if (robot.bay !== null) occupied.add(robot.bay);
    if (robot.status === "Charging") robot.task = `Charging at the ${dock.name.toLowerCase()}`;
  }
  let deliveryRobot = 0;
  const workingService = robots.filter(
    (robot) => robot.group === "Service" && robot.status === "Working",
  );
  const requests = requestSeeds.map(
    (
      [hole, source, items, category, amountCents, status, placed, due, lateMinutes, alcohol],
      i,
    ): GolfRequest => ({
      id: `JD-${5201 + i}`,
      member: golfMembers[i],
      destination:
        i === 2
          ? "Cabana 4"
          : i === 7
            ? "Court 3"
            : i === 9
              ? "18th green"
              : i === 11
                ? "Cabana 9"
                : i === 12
                  ? "Range, bay 12"
                  : `Hole ${hole}, ${i === 4 ? "fairway" : "tee box"}`,
      hole,
      source,
      items,
      category,
      amountCents,
      status,
      placed: 15 * 60 + placed,
      due: 15 * 60 + due,
      lateMinutes,
      robotId: status === "On the way" ? workingService[deliveryRobot++].id : null,
      alcohol: !!alcohol,
      idChecked: !!alcohol && status === "On the way",
      accepted: status !== "New",
      handedOver: status === "Delivered",
      deliveredMinute: status === "Delivered" ? 15 * 60 + placed + (i % 2 ? 9 : 8) : null,
    }),
  );
  const unbooked = new Set([12, 20, 28, 34, 39, 47, 55, 60, 67]);
  let memberIndex = 0;
  const teeTimes = Array.from({ length: 69 }, (_, i): GolfTeeTime => {
    const available = unbooked.has(i);
    return {
      id: `golf-tee-${i + 1}`,
      minute: 7 * 60 + 4 + i * 8,
      member: available ? "" : golfMembers[memberIndex++],
      players: available ? 0 : [4, 3, 4, 2][i % 4],
      caddies: available ? 0 : [2, 3, 2, 1][i % 4],
      holes: i > 64 ? 9 : 18,
      status: available
        ? "Available"
        : i < 62
          ? "On course"
          : i === 62
            ? "On the tee"
            : i < 65
              ? "Checked in"
              : "Booked",
    };
  });
  const shopSales = [7, 6, 9, 8, 5, 8, 9, 6, 7].flatMap((count, hour) =>
    Array.from({ length: count }, (_, index) => ({
      id: `golf-sale-${hour}-${index}`,
      minute: (hour + 7) * 60 + index * 3,
      amountCents: [1800, 2600, 4500, 1200, 3200][index % 5],
      member: golfMembers[(hour * 7 + index) % golfMembers.length],
    })),
  );
  return { version: 1, holes, robots, requests, teeTimes, shopSales, technicianSent: false };
}
export function golfOpenRequests(book: GolfBook) {
  return book.requests.filter((request) => !["Delivered", "Cancelled"].includes(request.status));
}
export function readGolfDashboard(book: GolfBook) {
  const requests = golfOpenRequests(book);
  const completed = book.requests.filter(
    (request) =>
      request.handedOver &&
      typeof request.deliveredMinute === "number" &&
      Number.isFinite(request.deliveredMinute),
  );
  return {
    openRequests: requests.length,
    lateRequests: requests.filter((request) => request.lateMinutes > 0).length,
    newRequests: requests.filter((request) => request.status === "New").length,
    idChecks: requests.filter((request) => request.alcohol && !request.idChecked).length,
    bookedTees: book.teeTimes.filter((time) => time.status !== "Available").length,
    membersPresent: new Set(
      book.teeTimes
        .filter((time) => ["On course", "On the tee", "Checked in"].includes(time.status))
        .map((time) => time.member),
    ).size,
    guestsPresent: book.teeTimes
      .filter((time) => ["On course", "On the tee", "Checked in"].includes(time.status))
      .reduce((sum, time) => sum + Math.max(0, time.players - 1), 0),
    golfers: book.teeTimes.reduce((sum, time) => sum + time.players, 0),
    groups: book.holes.reduce((sum, hole) => sum + hole.groups, 0),
    working: book.robots.filter((robot) => robot.status === "Working").length,
    ready: book.robots.filter((robot) => robot.status === "Ready").length,
    charging: book.robots.filter((robot) => robot.status === "Charging").length,
    down: book.robots.filter((robot) => robot.status === "Down").length,
    slowHoles: book.holes.filter((hole) => hole.pace >= 10).length,
    shopSales: book.shopSales.filter((sale) => sale.amountCents > 0).length,
    shopLastHour: book.shopSales.filter(
      (sale) =>
        sale.amountCents > 0 && sale.minute > golfNowMinute - 60 && sale.minute <= golfNowMinute,
    ).length,
    averageDeliveryMinutes: completed.length
      ? completed.reduce((sum, request) => sum + request.deliveredMinute! - request.placed, 0) /
        completed.length
      : 0,
    orderCents: book.requests
      .filter((request) => request.status !== "Cancelled")
      .reduce((sum, request) => sum + request.amountCents, 0),
    alerts:
      book.robots.filter((robot) => robot.status === "Down").length +
      book.holes.filter((hole) => hole.pace >= 10 && !hole.ranger).length +
      requests.filter((request) => request.lateMinutes > 0).length,
  };
}
export function acceptGolfRequest(book: GolfBook, id: string): GolfBook {
  const request = book.requests.find((row) => row.id === id);
  if (!request || request.status !== "New") return book;
  const point = book.admin?.servicePoints.find((row) => row.name === request.source);
  if (point && !point.accepting) throw new Error(`${point.name} has paused new requests.`);
  return {
    ...book,
    requests: book.requests.map((row) =>
      row.id === id ? { ...row, status: "Preparing", accepted: true } : row,
    ),
  };
}
export function checkGolfRequestId(book: GolfBook, id: string): GolfBook {
  return {
    ...book,
    requests: book.requests.map((request) =>
      request.id === id && request.alcohol ? { ...request, idChecked: true } : request,
    ),
  };
}
export function advanceGolfRequest(book: GolfBook, id: string): GolfBook {
  const request = book.requests.find((row) => row.id === id);
  if (!request || ["Delivered", "Cancelled"].includes(request.status)) return book;
  if (request.status === "New") return acceptGolfRequest(book, id);
  if (request.status === "On the way" && request.alcohol && !request.idChecked)
    throw new Error("Verify the member's ID before handing over an alcohol order.");
  const reserved = book.robots.find(
    (robot) =>
      robot.id === request.robotId &&
      robot.group === "Service" &&
      robot.status === "Ready" &&
      robot.bay === null,
  );
  const reservedByOthers = new Set(
    book.requests
      .filter((row) => row.id !== id && !["Delivered", "Cancelled"].includes(row.status))
      .map((row) => row.robotId),
  );
  const ready =
    reserved ??
    book.robots.find(
      (robot) =>
        robot.group === "Service" &&
        robot.status === "Ready" &&
        robot.bay === null &&
        !reservedByOthers.has(robot.id),
    );
  if (request.status === "Preparing" && !ready)
    throw new Error("No service robot is ready. Release one from the barn first.");
  const next: GolfRequestStatus = request.status === "Preparing" ? "On the way" : "Delivered";
  const updated: GolfBook = {
    ...book,
    requests: book.requests.map((row) =>
      row.id === id
        ? {
            ...row,
            status: next,
            robotId: next === "On the way" ? ready!.id : row.robotId,
            handedOver: next === "Delivered",
            deliveredMinute: next === "Delivered" ? golfNowMinute : row.deliveredMinute,
            lateMinutes:
              next === "Delivered" ? Math.max(0, golfNowMinute - row.due) : row.lateMinutes,
          }
        : row,
    ),
    robots: book.robots.map((robot) =>
      next === "On the way" && robot.id === ready?.id
        ? { ...robot, status: "Working", task: `Delivering ${id}`, hole: request.hole }
        : next === "Delivered" && robot.id === request.robotId
          ? { ...robot, status: "Ready", task: "Ready for a new assignment" }
          : robot,
    ),
  };
  return next === "Delivered"
    ? chargeGolfHouseAccount(
        updated,
        request.member,
        request.amountCents,
        request.id,
        `${request.items} · ${request.destination}`,
      )
    : updated;
}
export function sendGolfRobotToBarn(book: GolfBook, id: string): GolfBook {
  const robot = book.robots.find((row) => row.id === id);
  if (!robot || robot.bay !== null) return book;
  if (book.requests.some((request) => request.robotId === id && request.status === "On the way"))
    throw new Error("Complete this robot's delivery before returning it to the barn.");
  const occupied = new Set(book.robots.map((row) => row.bay));
  const dock = golfRobotDock(robot);
  const freeBay = Array.from({ length: dock.capacity }, (_, index) => dock.start + index + 1).find(
    (bay) => !occupied.has(bay),
  );
  if (!freeBay) throw new Error(`Every bay at the ${dock.name.toLowerCase()} is occupied.`);
  return {
    ...book,
    robots: book.robots.map((row) =>
      row.id === id
        ? {
            ...row,
            status: row.status === "Down" ? "Down" : "Charging",
            bay: freeBay,
            task:
              row.status === "Down"
                ? `Awaiting repair at the ${dock.name.toLowerCase()}`
                : `Charging at the ${dock.name.toLowerCase()}`,
          }
        : row,
    ),
  };
}
export function releaseGolfRobot(book: GolfBook, id: string): GolfBook {
  if (book.robots.some((robot) => robot.id === id && robot.bay !== null && robot.status === "Down"))
    throw new Error("Resolve the robot's fault before releasing it from repair.");
  return {
    ...book,
    robots: book.robots.map((robot) =>
      robot.id === id && robot.bay !== null
        ? { ...robot, bay: null, status: "Ready", task: "Ready for a new assignment" }
        : robot,
    ),
  };
}
export function dispatchGolfRanger(book: GolfBook, holeId: number): GolfBook {
  if (
    book.admin &&
    !book.admin.staff.some((person) => person.active && /ranger|starter/i.test(person.role))
  )
    throw new Error("Choose an active ranger or starter before dispatching to this hole.");
  return {
    ...book,
    holes: book.holes.map((hole) => (hole.id === holeId ? { ...hole, ranger: true } : hole)),
    ...(book.admin
      ? {
          admin: {
            ...book.admin,
            alerts: book.admin.alerts.map((alert) =>
              alert.category === "Course" && alert.holeId === holeId && alert.status === "Open"
                ? {
                    ...alert,
                    status: "Acknowledged" as const,
                    acknowledgedMinute: golfNowMinute,
                    assigneeId:
                      alert.assigneeId ??
                      book.admin!.staff.find(
                        (person) => person.active && /ranger|starter/i.test(person.role),
                      )?.id ??
                      null,
                  }
                : alert,
            ),
          },
        }
      : {}),
  };
}
export function assignGolfTechnician(book: GolfBook): GolfBook {
  if (book.technicianSent) return book;
  const technician = book.admin?.staff.find(
    (person) => person.active && /technician/i.test(person.role),
  );
  if (book.admin && !technician)
    throw new Error("Choose an active technician before assigning this repair.");
  const robot = book.robots.find((row) => row.name === "Dunelet");
  return {
    ...book,
    technicianSent: true,
    ...(book.admin
      ? {
          admin: {
            ...book.admin,
            alerts: book.admin.alerts.map((alert) =>
              alert.robotId === robot?.id && alert.status === "Open"
                ? {
                    ...alert,
                    status: "Acknowledged" as const,
                    acknowledgedMinute: golfNowMinute,
                    assigneeId: technician!.id,
                  }
                : alert,
            ),
          },
        }
      : {}),
  };
}
export function setGolfHoleCondition(
  book: GolfBook,
  holeId: number,
  condition: GolfHole["condition"],
): GolfBook {
  return {
    ...book,
    holes: book.holes.map((hole) => (hole.id === holeId ? { ...hole, condition } : hole)),
  };
}
export function golfAssistantReply(book: GolfBook, question: string) {
  const stats = readGolfDashboard(book);
  if (/cadd|tee|group/.test(question.toLowerCase()))
    return `${book.robots.filter((robot) => robot.group === "Caddies" && robot.status === "Ready").length} caddies are ready now. The next tee time is ${golfTime(book.teeTimes.find((time) => time.minute >= golfNowMinute)?.minute ?? golfNowMinute)}. Check the Course view before assigning the next group.`;
  if (/late|pace|slow|back nine/.test(question.toLowerCase()))
    return `${stats.lateRequests} requests are running late and ${stats.slowHoles} holes are over ten minutes behind. Hole 14 is ${book.holes[13].pace} minutes behind${book.holes[13].ranger ? ", with a ranger assigned" : ". A ranger has not been assigned yet"}.`;
  if (/barn|robot|charg|stuck/.test(question.toLowerCase()))
    return `${stats.working} robots are working, ${stats.ready} ready, ${stats.charging} charging and ${stats.down} down. ${book.robots.find((robot) => robot.name === "Dunelet")?.status !== "Down" ? "Dunelet is available after its recorded repair." : book.technicianSent ? "A technician is assigned to Dunelet." : "Dunelet needs a track inspection at hole 14."}`;
  return `${stats.openRequests} requests are open, ${stats.newRequests} awaiting acceptance. ${stats.bookedTees} of ${book.teeTimes.length} tee times are booked. This assistant reads the local club demo; its replies are selected by keyword.`;
}
