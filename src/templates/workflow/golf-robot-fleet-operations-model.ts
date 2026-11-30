import {
  golfAsOf,
  golfTime,
  golfMembers,
  golfRobotDepartment,
  type GolfBook,
  type GolfRequest,
  type GolfRobot,
} from "./golf-robot-fleet-model.ts";
import { readGolfAdmin } from "./golf-robot-fleet-admin-model.ts";

export type GolfMenuKind = GolfRequest["category"];
export const golfMenuKinds: GolfMenuKind[] = ["Drinks", "Food", "Comfort", "Golf gear", "Bags"];
export const golfMoney = (cents: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
const golfYards = [
  380, 495, 185, 395, 365, 170, 415, 350, 365, 390, 485, 175, 510, 345, 155, 425, 180, 490,
];
export const golfHoleYards = (hole: number) => golfYards[hole - 1];
export const golfServicePoints = [
  "Halfway lodge",
  "Club kitchen",
  "Club bar",
  "Pool terrace",
  "Pro shop",
  "Bag room",
];
export interface GolfMenuItem {
  id: string;
  name: string;
  kind: GolfMenuKind;
  priceCents: number;
  prep: number;
  points: string[];
  alcohol: boolean;
  available: boolean;
}
export interface GolfGroundJob {
  id: string;
  title: string;
  category: "Mowing" | "Bunkers" | "Spraying" | "Ball picking";
  robotId: string;
  fromHole: number;
  toHole: number;
  start: number;
  duration: number;
  status: "Scheduled" | "Running" | "Paused" | "Stopped" | "Done";
  progress: number;
  note: string;
}
export interface GolfClosure {
  id: string;
  hole: number;
  kind: "Closed" | "Ground under repair" | "Cart path only" | "Marked hazard";
  where: string;
  until: string;
  note: string;
  since: number;
  active: boolean;
  robotId?: string;
}
export interface GolfPin {
  hole: number;
  depth: "Front" | "Middle" | "Back";
  side: "Left" | "Center" | "Right";
  paces: number;
}
export interface GolfWorkOrder {
  id: string;
  title: string;
  kind: "Course" | "Robots";
  priority: "High" | "Medium" | "Low";
  where: string;
  robotId: string | null;
  assignee: string;
  due: string;
  status: "Open" | "In progress" | "Done";
  resolution: string;
}
export interface GolfRobotCare {
  robotId: string;
  issue: string;
  severity: "Fault" | "Watch";
  acknowledged: boolean;
  firmwareQueued: boolean;
  serviceBooked: boolean;
  swapBooked: boolean;
}
export interface GolfOperationsBook {
  menu: GolfMenuItem[];
  history: GolfRequest[];
  jobs: GolfGroundJob[];
  closures: GolfClosure[];
  pins: GolfPin[];
  workOrders: GolfWorkOrder[];
  care: GolfRobotCare[];
}
export interface GolfOperationsProps {
  path: string;
  book: GolfBook;
  onChange: (next: GolfBook, notice: string) => void;
  href: (path: string) => string;
}
const menuSeeds: [GolfMenuKind, string, number, number, number[], boolean?][] = [
  ["Drinks", "Citrus lager", 900, 1, [0, 2], true],
  ["Drinks", "Cedar pale ale", 800, 1, [2, 0], true],
  ["Drinks", "Copper pilsner", 800, 1, [2, 3], true],
  ["Drinks", "Berry spritz", 800, 1, [3, 0], true],
  ["Drinks", "Spiced tomato cocktail", 1400, 4, [2], true],
  ["Drinks", "Ginger lime cocktail", 1300, 4, [2, 0], true],
  ["Drinks", "Half-and-half tea", 600, 2, [0, 2]],
  ["Drinks", "Fresh lemonade", 500, 2, [3, 0]],
  ["Drinks", "Iced tea", 500, 1, [1, 0]],
  ["Drinks", "Cola", 400, 1, [0, 3, 1]],
  ["Drinks", "Electrolyte drink", 700, 1, [0]],
  ["Drinks", "Still water", 100, 1, [0, 3, 2]],
  ["Drinks", "Sparkling water", 400, 1, [3, 2]],
  ["Drinks", "Cold brew", 600, 3, [0]],
  ["Food", "Garden club sandwich", 1600, 9, [1]],
  ["Food", "Griddle burger", 1700, 12, [1]],
  ["Food", "Sea-salt fries", 600, 8, [1]],
  ["Food", "Herb chicken wrap", 1500, 6, [0, 1]],
  ["Food", "Stadium hot dog", 800, 4, [0]],
  ["Food", "Seasonal fruit cup", 1000, 3, [3, 0]],
  ["Food", "Trail protein box", 1400, 3, [0, 3]],
  ["Food", "Greenhouse salad", 1500, 7, [1, 3]],
  ["Food", "Warm pretzel bites", 900, 6, [0]],
  ["Comfort", "Fresh towel", 200, 1, [3, 0]],
  ["Comfort", "Mineral sunscreen", 400, 1, [3, 0]],
  ["Comfort", "Ice bucket", 400, 2, [3]],
  ["Comfort", "Cooling towel", 600, 1, [0, 3]],
  ["Comfort", "Insect repellent", 500, 1, [0]],
  ["Golf gear", "Tour balls, sleeve", 1800, 3, [4]],
  ["Golf gear", "Glove, medium", 2000, 3, [4]],
  ["Golf gear", "Glove, large", 2000, 3, [4]],
  ["Golf gear", "Wood tees", 500, 2, [4]],
  ["Golf gear", "Ball marker", 800, 2, [4]],
  ["Golf gear", "Divot tool", 1200, 2, [4]],
  ["Bags", "Bring my bag", 0, 2, [5]],
  ["Bags", "Store my bag", 0, 2, [5]],
  ["Bags", "Club cleaning", 1000, 5, [5]],
];
export function createGolfOperations(book: GolfBook): GolfOperationsBook {
  const menu = menuSeeds.map(([kind, name, priceCents, prep, points, alcohol], i) => ({
    id: `golf-menu-${i + 1}`,
    name,
    kind,
    priceCents,
    prep,
    points: points.map((p) => golfServicePoints[p]),
    alcohol: !!alcohol,
    available: ![21, 22].includes(i),
  }));
  const history: GolfRequest[] = [];
  for (let day = 0; day < 7; day++) {
    const count = [156, 232, 106, 319, 352, 274, 207][day];
    for (let i = 0; i < count; i++) {
      const item = menu[(i * 7 + day * 3) % menu.length];
      const placed = 430 + ((i * 13) % Math.max(1, day === 0 ? 470 : 590));
      const cancelled = (i + day) % 29 === 0;
      const minutes = 5 + (i % 10);
      history.push({
        id: `JD-H${day}-${String(i + 1).padStart(3, "0")}`,
        member: golfMembers[(i + day * 9) % 60],
        destination: `Hole ${1 + (i % 18)}, tee box`,
        hole: 1 + (i % 18),
        source: item.points[0],
        items: item.name,
        category: item.kind,
        menuItemId: item.id,
        amountCents: item.priceCents,
        status: cancelled ? "Cancelled" : "Delivered",
        placed: placed - day * 1440,
        due: placed + 12 - day * 1440,
        lateMinutes: cancelled ? 0 : Math.max(0, minutes - 12),
        robotId: null,
        alcohol: item.alcohol,
        idChecked: item.alcohol && !cancelled,
        accepted: true,
        handedOver: !cancelled,
        deliveredMinute: cancelled ? null : placed + minutes - day * 1440,
      });
    }
  }
  const grounds = book.robots.filter((r) => golfRobotDepartment(r) === "Grounds");
  const jobSeeds: [
    string,
    GolfGroundJob["category"],
    string,
    number,
    number,
    number,
    number,
    GolfGroundJob["status"],
    number,
  ][] = [
    ["Mow fairways", "Mowing", "Meadow", 1, 9, 310, 150, "Done", 100],
    ["Mow fairways", "Mowing", "Stripeleaf", 10, 18, 315, 155, "Done", 100],
    ["Mow rough", "Mowing", "Meadow", 1, 4, 850, 120, "Running", 58],
    ["Mow rough", "Mowing", "Prairie", 5, 9, 480, 170, "Done", 100],
    ["Cut greens", "Mowing", "Moss", 1, 9, 330, 140, "Done", 100],
    ["Cut greens", "Mowing", "Clover", 10, 18, 330, 140, "Done", 100],
    ["Rake bunkers", "Bunkers", "Pebble", 1, 9, 850, 120, "Running", 58],
    ["Rake bunkers", "Bunkers", "Dunelet", 10, 18, 890, 110, "Stopped", 20],
    ["Rake practice bunker", "Bunkers", "Pebble", 1, 1, 420, 40, "Done", 100],
    ["Rake bunkers", "Bunkers", "Dunelet", 1, 9, 510, 140, "Done", 100],
    ["Spray greens", "Spraying", "Drizzle", 1, 18, 1170, 90, "Scheduled", 0],
    ["Pick the range", "Ball picking", "Gather", 1, 1, 360, 60, "Done", 100],
    ["Pick the range", "Ball picking", "Gather", 1, 1, 600, 60, "Done", 100],
    ["Pick the range", "Ball picking", "Gather", 1, 1, 880, 120, "Running", 33],
  ];
  const jobs = jobSeeds.map(
    ([title, category, name, fromHole, toHole, start, duration, status, progress], i) => ({
      id: `golf-job-${i + 1}`,
      title,
      category,
      robotId: grounds.find((r) => r.name === name)!.id,
      fromHole,
      toHole,
      start,
      duration,
      status,
      progress,
      note: status === "Stopped" ? "Track jammed in the bunker on 14" : "",
    }),
  );
  const dune = book.robots.find((r) => r.name === "Dunelet")!;
  const closureSeeds: [number, GolfClosure["kind"], string, string, string][] = [
    [
      14,
      book.holes[13].condition === "Open" ? "Ground under repair" : book.holes[13].condition,
      "greenside bunker",
      "Until the rake is repaired",
      "Rake track jammed in the sand. Take the nearest free relief.",
    ],
    [
      7,
      "Ground under repair",
      "fairway near the distance marker",
      "End of today",
      "Sprinkler leak. Stay outside the roped area.",
    ],
    [
      4,
      "Cart path only",
      "fairway and rough",
      "Through tomorrow",
      "The low fairway is soft after irrigation.",
    ],
    [
      13,
      "Cart path only",
      "fairway and rough",
      "Through tomorrow",
      "Wet turf on the left side of the fairway.",
    ],
    [
      11,
      "Marked hazard",
      "lake bank right of the green",
      "Until repaired",
      "Red stakes mark the washed-out bank.",
    ],
    [
      9,
      "Ground under repair",
      "new sod right of the fairway",
      "Nov 26",
      "Please keep carts off the new turf.",
    ],
  ];
  const closures = closureSeeds.map(([hole, kind, where, until, note], i) => ({
    id: `golf-closure-${i + 1}`,
    hole,
    kind,
    where,
    until,
    note,
    since: i === 0 ? 902 : 360,
    active: i !== 0 || book.holes[13].condition !== "Open",
    ...(i === 0 ? { robotId: dune.id } : {}),
  }));
  const workSeeds: [
    string,
    GolfWorkOrder["kind"],
    GolfWorkOrder["priority"],
    string,
    string,
    GolfWorkOrder["status"],
    string,
  ][] = [
    ["Free Dunelet’s track from the bunker", "Robots", "High", "Dunelet", "", "Open", ""],
    ["Calibrate Drizzle’s nozzles", "Robots", "High", "Drizzle", "Quinn Grove", "Open", ""],
    ["Rebuild the washed-out bank on 11", "Course", "Medium", "Hole 11, lake bank", "", "Open", ""],
    ["Sharpen the reels on Moss", "Robots", "Medium", "Moss", "Theo Elm", "Open", ""],
    [
      "Top up bunker sand on 3",
      "Course",
      "Low",
      "Hole 3, greenside bunker",
      "Remy Hart",
      "Open",
      "",
    ],
    ["Patch the cart path edge on 4", "Course", "Low", "Hole 4, cart path", "", "Open", ""],
    [
      "Fix the sprinkler leak on 7",
      "Course",
      "High",
      "Hole 7, fairway",
      "Leila Birch",
      "In progress",
      "",
    ],
    [
      "Replace Caddie 22’s wheel motor",
      "Robots",
      "High",
      "Caddie 22",
      "Theo Elm",
      "In progress",
      "",
    ],
    [
      "Lay new sod beside 9 fairway",
      "Course",
      "Medium",
      "Hole 9, fairway",
      "Amara Vale",
      "In progress",
      "",
    ],
    [
      "Replace the cup liner on 16",
      "Course",
      "Low",
      "Hole 16, green",
      "Amara Vale",
      "Done",
      "New liner installed before the first group.",
    ],
    [
      "Clean the pump-house filter",
      "Course",
      "Medium",
      "Pump house",
      "Leila Birch",
      "Done",
      "Filter flushed and water pressure checked.",
    ],
    [
      "Fix Gather’s basket hinge",
      "Robots",
      "Low",
      "Gather",
      "Quinn Grove",
      "Done",
      "New pin installed; two collection passes tested.",
    ],
  ];
  const workOrders = workSeeds.map(
    ([title, kind, priority, where, assignee, status, resolution], i) => ({
      id: `JD-M${412 - i}`,
      title,
      kind,
      priority,
      where,
      robotId: kind === "Robots" ? (book.robots.find((r) => r.name === where)?.id ?? null) : null,
      assignee,
      due: golfAsOf.slice(0, 10),
      status,
      resolution,
    }),
  );
  const careNames = ["Dunelet", "Caddie 22", "Spritz", "Juniper", "Caddie 09", "Shade", "Bounce"];
  const issues = [
    "Track jammed in the greenside bunker",
    "Left wheel motor fault",
    "Cooler temperature rising",
    "Lid latch needs a second try",
    "Follow distance drifting on slopes",
    "Battery capacity wearing down",
    "Collector brush worn",
  ];
  return {
    menu,
    history,
    jobs,
    closures,
    workOrders,
    pins: book.holes.map((h, i) => ({
      hole: h.id,
      depth: (["Back", "Middle", "Front"] as const)[i % 3],
      side: (["Left", "Right", "Center"] as const)[(i + Math.floor(i / 3)) % 3],
      paces: [22, 17, 7, 23, 8, 12][i % 6],
    })),
    care: careNames.map((name, i) => ({
      robotId: book.robots.find((r) => r.name === name)!.id,
      issue: issues[i],
      severity: i < 2 ? "Fault" : "Watch",
      acknowledged: i === 0 && book.technicianSent,
      firmwareQueued: false,
      serviceBooked: false,
      swapBooked: false,
    })),
  };
}
export function readGolfOperations(book: GolfBook) {
  return book.operations ?? createGolfOperations(book);
}
function withOperations(book: GolfBook, operations: GolfOperationsBook): GolfBook {
  return { ...book, operations };
}
export function golfAllRequests(book: GolfBook) {
  return [...book.requests, ...readGolfOperations(book).history];
}
export function golfRequestDay(request: GolfRequest) {
  return request.placed >= 0 ? 0 : Math.ceil(-request.placed / 1440);
}
export function golfRequestStats(book: GolfBook) {
  const all = golfAllRequests(book);
  const today = all.filter((r) => r.placed >= 0);
  const complete = all.filter((r) => r.status === "Delivered");
  return {
    all,
    today,
    weekly: all.length,
    revenue: complete.reduce((sum, r) => sum + r.amountCents, 0),
    late: complete.filter((r) => r.lateMinutes > 0).length,
    average: complete.length
      ? complete.reduce((sum, r) => sum + r.deliveredMinute! - r.placed, 0) / complete.length
      : 0,
  };
}
export function saveGolfMenuItem(book: GolfBook, draft: GolfMenuItem) {
  if (!draft.name.trim()) throw new Error("Enter an item name.");
  if (!golfMenuKinds.includes(draft.kind)) throw new Error("Choose an item kind.");
  if (!Number.isSafeInteger(draft.priceCents) || draft.priceCents < 0)
    throw new Error("Price must be a valid amount, including zero for free items.");
  if (!Number.isInteger(draft.prep) || draft.prep < 1 || draft.prep > 120)
    throw new Error("Prep time must be between 1 and 120 minutes.");
  if (!draft.points.length || draft.points.some((p) => !golfServicePoints.includes(p)))
    throw new Error("Choose at least one service point.");
  const operations = readGolfOperations(book);
  const item = { ...draft, name: draft.name.trim(), points: [...new Set(draft.points)] };
  if (
    operations.menu.some(
      (row) => row.id !== item.id && row.name.toLowerCase() === item.name.toLowerCase(),
    )
  )
    throw new Error("An item with this name already exists.");
  return withOperations(book, {
    ...operations,
    menu: operations.menu.some((row) => row.id === item.id)
      ? operations.menu.map((row) => (row.id === item.id ? item : row))
      : [...operations.menu, item],
  });
}
export function toggleGolfMenuItem(book: GolfBook, id: string) {
  const operations = readGolfOperations(book);
  return withOperations(book, {
    ...operations,
    menu: operations.menu.map((item) =>
      item.id === id ? { ...item, available: !item.available } : item,
    ),
  });
}
export function cancelGolfRequest(book: GolfBook, id: string) {
  const request = book.requests.find((r) => r.id === id);
  if (!request || request.status === "Cancelled") return book;
  if (request.status === "Delivered") throw new Error("A handed-over request cannot be cancelled.");
  return {
    ...book,
    requests: book.requests.map((r) =>
      r.id === id ? { ...r, status: "Cancelled", lateMinutes: 0 } : r,
    ),
    robots: book.robots.map((r) =>
      r.id === request.robotId && request.status === "On the way"
        ? { ...r, status: "Ready", task: "Ready for a new assignment" }
        : r,
    ),
  } satisfies GolfBook;
}
export function reassignGolfRequest(book: GolfBook, id: string, robotId: string) {
  const request = book.requests.find((r) => r.id === id);
  if (!request || ["Delivered", "Cancelled"].includes(request.status))
    throw new Error("Choose an active request.");
  if (request.robotId === robotId) return book;
  const robot = book.robots.find((r) => r.id === robotId);
  if (!robot || robot.group !== "Service" || robot.status !== "Ready" || robot.bay !== null)
    throw new Error("Choose a ready service robot that is off its charging bay.");
  if (
    book.requests.some(
      (r) => r.id !== id && r.robotId === robotId && !["Delivered", "Cancelled"].includes(r.status),
    )
  )
    throw new Error("This robot is reserved for another request.");
  return {
    ...book,
    requests: book.requests.map((r) => (r.id === id ? { ...r, robotId } : r)),
    robots: book.robots.map((r) =>
      r.id === robotId && request.status === "On the way"
        ? { ...r, status: "Working", hole: request.hole, task: `Delivering ${id}` }
        : r.id === request.robotId && request.status === "On the way"
          ? { ...r, status: "Ready", task: "Ready for a new assignment" }
          : r,
    ),
  } satisfies GolfBook;
}
export function saveGolfClosure(book: GolfBook, draft: GolfClosure) {
  if (!Number.isInteger(draft.hole) || draft.hole < 1 || draft.hole > 18)
    throw new Error("Choose a hole between 1 and 18.");
  if (!draft.where.trim() || !draft.note.trim() || !draft.until.trim())
    throw new Error("Add a location, end condition and note for the starter.");
  const operations = readGolfOperations(book);
  const closures = operations.closures.some((c) => c.id === draft.id)
    ? operations.closures.map((c) => (c.id === draft.id ? draft : c))
    : [...operations.closures, draft];
  return syncGolfClosures(withOperations(book, { ...operations, closures }), draft.hole);
}
function syncGolfClosures(book: GolfBook, hole: number) {
  const active = readGolfOperations(book).closures.filter((c) => c.hole === hole && c.active);
  const condition = active.some((c) => c.kind === "Closed")
    ? "Closed"
    : active.some((c) => c.kind === "Ground under repair")
      ? "Ground under repair"
      : "Open";
  return {
    ...book,
    holes: book.holes.map((h) => (h.id === hole ? { ...h, condition } : h)),
  } satisfies GolfBook;
}
export function endGolfClosure(book: GolfBook, id: string) {
  const operations = readGolfOperations(book);
  const closure = operations.closures.find((c) => c.id === id);
  if (!closure) return book;
  return syncGolfClosures(
    withOperations(book, {
      ...operations,
      closures: operations.closures.map((c) => (c.id === id ? { ...c, active: false } : c)),
    }),
    closure.hole,
  );
}
export function saveGolfPin(book: GolfBook, pin: GolfPin) {
  if (!Number.isInteger(pin.paces) || pin.paces < 1 || pin.paces > 40)
    throw new Error("Pin depth must be between 1 and 40 paces.");
  const operations = readGolfOperations(book);
  return withOperations(book, {
    ...operations,
    pins: operations.pins.map((p) => (p.hole === pin.hole ? pin : p)),
  });
}
export function saveGolfGroundJob(book: GolfBook, draft: GolfGroundJob) {
  if (!draft.title.trim()) throw new Error("Enter a job title.");
  const robot = book.robots.find((r) => r.id === draft.robotId);
  if (!robot || golfRobotDepartment(robot) !== "Grounds")
    throw new Error("Choose a grounds robot.");
  if (robot.status === "Down") throw new Error("Repair the robot before scheduling another job.");
  if (
    !Number.isInteger(draft.fromHole) ||
    !Number.isInteger(draft.toHole) ||
    draft.fromHole < 1 ||
    draft.toHole > 18 ||
    draft.fromHole > draft.toHole
  )
    throw new Error("Choose a valid range of holes.");
  if (
    !Number.isInteger(draft.start) ||
    !Number.isInteger(draft.duration) ||
    draft.duration < 15 ||
    draft.duration > 480 ||
    draft.start < 300 ||
    draft.start + draft.duration > 1260
  )
    throw new Error("Schedule 15–480 minutes between 5 AM and 9 PM.");
  const operations = readGolfOperations(book);
  if (
    operations.jobs.some(
      (j) =>
        j.id !== draft.id &&
        j.robotId === draft.robotId &&
        j.status !== "Done" &&
        draft.start < j.start + j.duration &&
        draft.start + draft.duration > j.start,
    )
  )
    throw new Error("This robot already has a job during that time.");
  return withOperations(book, {
    ...operations,
    jobs: operations.jobs.some((j) => j.id === draft.id)
      ? operations.jobs.map((j) => (j.id === draft.id ? draft : j))
      : [...operations.jobs, { ...draft, title: draft.title.trim() }],
  });
}
export function changeGolfGroundJob(book: GolfBook, id: string, status: GolfGroundJob["status"]) {
  const operations = readGolfOperations(book);
  const job = operations.jobs.find((j) => j.id === id);
  if (!job) return book;
  const robot = book.robots.find((r) => r.id === job.robotId)!;
  if ((status === "Running" || status === "Done") && robot.status === "Down")
    throw new Error("Repair this robot before resuming or completing its job.");
  if (status === "Running" && robot.bay !== null)
    throw new Error("Release this robot from its charging bay before starting its job.");
  if (
    status === "Running" &&
    operations.jobs.some((j) => j.id !== id && j.robotId === job.robotId && j.status === "Running")
  )
    throw new Error("The robot is already running another job.");
  return {
    ...withOperations(book, {
      ...operations,
      jobs: operations.jobs.map((j) =>
        j.id === id ? { ...j, status, progress: status === "Done" ? 100 : j.progress } : j,
      ),
    }),
    robots: book.robots.map((r) =>
      r.id === job.robotId
        ? {
            ...r,
            status: status === "Running" ? "Working" : r.status === "Down" ? "Down" : "Ready",
            task:
              status === "Running"
                ? job.title
                : status === "Done"
                  ? "Ready for a new assignment"
                  : `${job.title} paused`,
          }
        : r,
    ),
  } satisfies GolfBook;
}
export function saveGolfWorkOrder(book: GolfBook, draft: GolfWorkOrder) {
  if (!draft.title.trim() || !draft.where.trim()) throw new Error("Enter a title and location.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.due) || Number.isNaN(Date.parse(draft.due)))
    throw new Error("Choose a valid due date.");
  const operations = readGolfOperations(book);
  return withOperations(book, {
    ...operations,
    workOrders: operations.workOrders.some((w) => w.id === draft.id)
      ? operations.workOrders.map((w) => (w.id === draft.id ? draft : w))
      : [draft, ...operations.workOrders],
  });
}
export function changeGolfWorkOrder(
  book: GolfBook,
  id: string,
  status: GolfWorkOrder["status"],
  resolution = "",
) {
  const operations = readGolfOperations(book);
  const work = operations.workOrders.find((w) => w.id === id);
  if (!work) return book;
  if (status === "Done" && !resolution.trim())
    throw new Error("Describe the repair and test before closing this work order.");
  let next = withOperations(book, {
    ...operations,
    workOrders: operations.workOrders.map((w) =>
      w.id === id
        ? { ...w, status, resolution: status === "Done" ? resolution.trim() : w.resolution }
        : w,
    ),
    care: operations.care.map((c) =>
      c.robotId === work.robotId
        ? {
            ...c,
            acknowledged: status !== "Open",
            ...(status === "Done" ? { issue: "", serviceBooked: false } : {}),
          }
        : c,
    ),
  });
  if (status === "Done" && work.robotId) {
    next = {
      ...next,
      robots: next.robots.map((r) =>
        r.id === work.robotId && r.status === "Down"
          ? { ...r, status: "Ready", task: "Repair tested; ready for a new assignment" }
          : r,
      ),
    };
    for (const closure of operations.closures.filter((c) => c.robotId === work.robotId && c.active))
      next = endGolfClosure(next, closure.id);
    const admin = readGolfAdmin(next);
    next = {
      ...next,
      admin: {
        ...admin,
        alerts: admin.alerts.map((a) =>
          a.robotId === work.robotId
            ? {
                ...a,
                status: "Resolved",
                resolvedMinute: 15 * 60 + 20,
                resolution: resolution.trim(),
              }
            : a,
        ),
      },
    };
  }
  return next;
}
export function updateGolfRobotCare(
  book: GolfBook,
  robotId: string,
  field: "acknowledged" | "serviceBooked" | "swapBooked" | "firmwareQueued",
) {
  const operations = readGolfOperations(book);
  const existing = operations.care.find((c) => c.robotId === robotId);
  const entry = existing
    ? { ...existing, [field]: !existing[field] }
    : {
        robotId,
        issue: "",
        severity: "Watch" as const,
        acknowledged: false,
        serviceBooked: false,
        swapBooked: false,
        firmwareQueued: false,
        [field]: true,
      };
  return withOperations(book, {
    ...operations,
    care: existing
      ? operations.care.map((c) => (c.robotId === robotId ? entry : c))
      : [...operations.care, entry],
  });
}
export function golfRobotHours(robot: GolfRobot) {
  return 380 + Number(robot.id.replace(/\D/g, "")) * 43;
}
export function golfJobRange(job: GolfGroundJob) {
  return `${golfTime(job.start)} to ${golfTime(job.start + job.duration)}`;
}
