import { golfAsOf, golfClubName, golfNowMinute, type GolfBook } from "./golf-robot-fleet-model.ts";
import { readGolfClubMembers, type GolfClubMember } from "./golf-robot-fleet-club-model.ts";

export const golfEventFormats = [
  "Individual Stableford",
  "Stroke play",
  "Four-ball better ball",
  "Four-person scramble",
  "Clinic",
] as const;
export type GolfEventFormat = (typeof golfEventFormats)[number];
export type GolfEventEntry = {
  id: string;
  memberId: string;
  handicap: number;
  playingHandicap: number;
  group: number;
  scores: (number | null)[];
  posted: boolean;
  paid: boolean;
};
export type GolfEvent = {
  id: string;
  name: string;
  date: string;
  format: GolfEventFormat;
  status: "Live" | "Upcoming" | "Results";
  holes: 9 | 18;
  firstHole?: 1 | 10;
  tees: "White" | "Yellow" | "Red";
  firstTee: number;
  interval: 8 | 10 | 12;
  start: "Tee times" | "Shotgun";
  capacity: number;
  feeCents: number;
  entriesOpen: boolean;
  entries: GolfEventEntry[];
};
export type GolfStaffRole =
  | "General manager"
  | "Head golf professional"
  | "Starters"
  | "Rangers"
  | "Food and beverage"
  | "Grounds and course care"
  | "Robot technicians"
  | "Front desk";
export const golfStaffRoles: GolfStaffRole[] = [
  "General manager",
  "Head golf professional",
  "Starters",
  "Rangers",
  "Food and beverage",
  "Grounds and course care",
  "Robot technicians",
  "Front desk",
];
export type GolfAdminStaff = {
  id: string;
  name: string;
  email: string;
  role: GolfStaffRole;
  active: boolean;
};
export type GolfAlert = {
  id: string;
  title: string;
  description: string;
  category: "Course" | "Weather" | "Robots" | "Service" | "Members";
  severity: "Critical" | "Warning" | "Info";
  status: "Open" | "Acknowledged" | "Resolved";
  minute: number;
  assigneeId: string | null;
  acknowledgedMinute: number | null;
  resolvedMinute: number | null;
  snoozedUntil: number | null;
  resolution: string;
  location: string;
  robotId?: string;
  holeId?: number;
  requestId?: string;
  memberId?: string;
};
export type GolfClubProfile = {
  name: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  timeZone: "America/New_York" | "America/Chicago" | "America/Denver" | "America/Los_Angeles";
  founded: number;
};
export type GolfCourseSetup = {
  teeInterval: number;
  firstTee: number;
  lastTee: number;
  guestFeeCents: number;
  cartFeeCents: number;
  twilightMinute: number;
  twilightFeeCents: number;
};
export type GolfOpeningHours = {
  id: string;
  name: string;
  weekdayOpen: number;
  weekdayClose: number;
  weekendOpen: number;
  weekendClose: number;
  note: string;
};
export type GolfServicePoint = {
  id: string;
  name: string;
  open: number;
  close: number;
  accepting: boolean;
  capacity: number;
  targetMinutes: number;
  prepMinutes: number;
  robotIds: string[];
};
export type GolfIntegration = {
  id: string;
  name: string;
  category: "Club systems" | "Fleet" | "Member services";
  description: string;
  configured: boolean;
  endpoint: string;
};
export type GolfNotification = {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  email: boolean;
  app: boolean;
  sms: boolean;
  roles: GolfStaffRole[];
  thresholdMinutes: number;
};
export type GolfAdminBook = {
  events: GolfEvent[];
  alerts: GolfAlert[];
  staff: GolfAdminStaff[];
  profile: GolfClubProfile;
  course: GolfCourseSetup;
  hours: GolfOpeningHours[];
  servicePoints: GolfServicePoint[];
  integrations: GolfIntegration[];
  notifications: GolfNotification[];
};
export type GolfAdminChange = { book: GolfBook; notice: string };
export type GolfAdminProps = {
  path: string;
  book: GolfBook;
  onChange: (book: GolfBook, notice: string) => void;
  href: (path: string) => string;
};

export const golfStrokeIndexes = [7, 3, 15, 9, 1, 17, 11, 5, 13, 8, 2, 16, 4, 6, 18, 12, 14, 10];
const day = (offset: number) => {
  const value = new Date(golfAsOf.slice(0, 10) + "T12:00:00Z");
  value.setUTCDate(value.getUTCDate() + offset);
  return value.toISOString().slice(0, 10);
};
const whole = (value: number, minimum: number, maximum: number) =>
  Number.isSafeInteger(value) && value >= minimum && value <= maximum;

export function createGolfAdminBook(book: GolfBook): GolfAdminBook {
  const members = readGolfClubMembers(book);
  const participants = members.filter(
    (member): member is GolfClubMember & { handicap: number } => member.handicap !== null,
  );
  const names = [
    "Club Stableford League",
    "Autumn Pairs",
    "Twilight Scramble",
    "Member Guest Day",
    "Junior Skills Clinic",
    "Seasonal Stableford",
    "Club Medal",
    "Community Shotgun",
    "Senior Stableford",
  ];
  function makeEvent(index: number, archived = false): GolfEvent {
    const count = archived
      ? 16 + (index % 4) * 4
      : index === 0
        ? 28
        : [18, 36, 44, 8, 32, 24, 40, 10][index - 1];
    const format: GolfEventFormat =
      index === 2
        ? "Four-person scramble"
        : index === 1 || index === 3
          ? "Four-ball better ball"
          : index === 4
            ? "Clinic"
            : index === 6
              ? "Stroke play"
              : "Individual Stableford";
    return {
      id: `${archived ? "result" : "event"}-${index + 1}`,
      name: archived
        ? [
            "Autumn Medal",
            "Members Four-ball",
            "Twilight Scramble",
            "Weekend Pairs",
            "Club Stableford",
            "Senior League",
            "November Medal",
            "Community Scramble",
          ][index]
        : names[index],
      date: day(archived ? -7 - index * 3 : index ? index + Math.floor(index / 2) : 0),
      format: archived && index === 4 ? "Individual Stableford" : format,
      status: archived ? "Results" : index === 0 ? "Live" : "Upcoming",
      holes: 18,
      tees: "White",
      firstTee: index === 0 ? 664 : index % 3 === 0 ? 540 : 544,
      interval: 8,
      start: index === 2 || index === 3 || index === 7 ? "Shotgun" : "Tee times",
      capacity: index === 2 ? 36 : index === 4 ? 12 : index === 8 ? 16 : 48,
      feeCents: [2000, 1800, 3500, 6500, 1500, 2500, 5000, 4000, 2000][index] ?? 2000,
      entriesOpen: !archived && index > 0 && ![1, 2, 3].includes(index),
      entries: Array.from(
        { length: Math.min(count, participants.length) },
        (_, player): GolfEventEntry => {
          const member =
            participants[(player + (archived ? index * 3 : index * 2)) % participants.length];
          const through = archived
            ? 18
            : index === 0
              ? [18, 17, 16, 15, 13, 12, 11][Math.floor(player / 4)]
              : 0;
          return {
            id: `${archived ? "result" : "event"}-${index + 1}-entry-${player + 1}`,
            memberId: member.id,
            handicap: member.handicap,
            playingHandicap: Math.round(member.handicap * 1.1),
            group: Math.floor(player / 4),
            scores: book.holes.map((hole, h) =>
              h < through
                ? Math.max(
                    1,
                    hole.par +
                      (((format === "Four-person scramble" ? Math.floor(player / 4) : player) * 7 +
                        h * 3) %
                        5) -
                      1,
                  )
                : null,
            ),
            posted: archived,
            paid: player % 5 !== 0,
          };
        },
      ),
    };
  }
  const staff = Array.from({ length: 30 }, (_, index): GolfAdminStaff => ({
    id: `golf-staff-${index + 1}`,
    name: members[(index + 30) % members.length].name,
    email: `staff${index + 1}@juniperdunes.example.com`,
    role: golfStaffRoles[index % golfStaffRoles.length],
    active: index < 20,
  }));
  const stuck = book.robots.find((robot) => robot.name === "Dunelet");
  const late = book.requests.find((request) => request.lateMinutes > 0);
  const beer = book.requests.find((request) => request.alcohol && !request.idChecked);
  const seeds: Omit<
    GolfAlert,
    | "id"
    | "status"
    | "assigneeId"
    | "acknowledgedMinute"
    | "resolvedMinute"
    | "snoozedUntil"
    | "resolution"
  >[] = [
    {
      title: `${stuck?.name ?? "Bunker rake"} needs a track inspection on 14`,
      description:
        "Send a technician and keep the work area clear until the inspection is complete.",
      category: "Robots",
      severity: "Critical",
      minute: 902,
      location: "Hole 14, greenside bunker",
      robotId: stuck?.id,
      holeId: 14,
    },
    {
      title: "An alcohol order still needs an ID check",
      description: "Verify the member's age before releasing the drinks order.",
      category: "Service",
      severity: "Warning",
      minute: 897,
      location: "Club bar",
      requestId: beer?.id,
    },
    {
      title: "Hole 14 is 14 minutes behind pace",
      description: "Dispatch a ranger to time the group and keep the next tee clear.",
      category: "Course",
      severity: "Warning",
      minute: 908,
      location: "Hole 14",
      holeId: 14,
    },
    {
      title: "Two tee groups need caddie cover",
      description: "Review the late-afternoon allocation and offer push carts where needed.",
      category: "Members",
      severity: "Warning",
      minute: 912,
      location: "Caddie shed",
    },
    {
      title: `${late?.robotId ? (book.robots.find((r) => r.id === late.robotId)?.name ?? "A service robot") : "A service robot"} is late on a delivery`,
      description: "Review the request and arrange cover from the nearest service point.",
      category: "Service",
      severity: "Warning",
      minute: 916,
      location: late?.destination ?? "Hole 14",
      requestId: late?.id,
      robotId: late?.robotId ?? undefined,
    },
    {
      title: "Club bar has no ready service robot",
      description: "Assign a ready beverage cart before the next order is dispatched.",
      category: "Service",
      severity: "Info",
      minute: 890,
      location: "Club bar",
    },
    {
      title: "A member account needs front-desk review",
      description: "Confirm the account balance with the member before the next charge.",
      category: "Members",
      severity: "Info",
      minute: 919,
      location: "Front desk",
      memberId: members[6].id,
    },
    {
      title: "Pool service closes at sunset",
      description: "Call last orders and arrange a return to the barn before closing.",
      category: "Course",
      severity: "Info",
      minute: 900,
      location: "Pool terrace",
    },
  ];
  const alerts: GolfAlert[] = seeds.map((seed, index) => ({
    ...seed,
    id: `golf-alert-${index + 1}`,
    status:
      (index === 0 && (book.technicianSent || stuck?.status !== "Down")) ||
      (index === 2 && book.holes.find((hole) => hole.id === 14)?.ranger)
        ? "Acknowledged"
        : "Open",
    assigneeId:
      index === 1 ? staff[4].id : index === 3 ? staff[2].id : index === 7 ? staff[0].id : null,
    acknowledgedMinute:
      (index === 0 && book.technicianSent) ||
      (index === 2 && book.holes.find((hole) => hole.id === 14)?.ranger)
        ? golfNowMinute
        : null,
    resolvedMinute: null,
    snoozedUntil: index === 7 ? 990 : null,
    resolution: "",
  }));
  for (let index = 0; index < 9; index++)
    alerts.push({
      category: (
        [
          "Course",
          "Robots",
          "Course",
          "Members",
          "Service",
          "Course",
          "Robots",
          "Course",
          "Robots",
        ] as const
      )[index],
      description: "A recorded handover from the earlier duty team.",
      location: "Club operations",
      id: `golf-alert-history-${index + 1}`,
      title: [
        "Morning range inspection",
        "Lost connection restored",
        "Earlier tee delay",
        "Member collection arranged",
        "Service delivery completed",
        "Wet area checked",
        "Charging bay cleared",
        "Starter handover completed",
        "Range collection completed",
      ][index],
      severity: "Info",
      status: index < 4 ? "Acknowledged" : "Resolved",
      minute: 720 + index * 10,
      assigneeId: staff[index % staff.length].id,
      acknowledgedMinute: 724 + index * 10,
      resolvedMinute: index < 4 ? null : 735 + index * 10,
      snoozedUntil: null,
      resolution: index < 4 ? "" : "Checked and completed by the duty team.",
    });
  const pointNames = [
    "Halfway lodge",
    "Club kitchen",
    "Club bar",
    "Pool terrace",
    "Pro shop",
    "Bag room",
  ];
  return {
    events: [
      ...Array.from({ length: 9 }, (_, index) => makeEvent(index)),
      ...Array.from({ length: 8 }, (_, index) => makeEvent(index, true)),
    ],
    alerts,
    staff,
    profile: {
      name: `${golfClubName} Golf Club`,
      address: "1840 Juniper Dunes Way, Charleston, SC 29401",
      phone: "(843) 555-0196",
      email: "frontdesk@juniperdunes.example.com",
      website: "juniperdunes.example.com",
      timeZone: "America/New_York",
      founded: 1988,
    },
    course: {
      teeInterval: 8,
      firstTee: 424,
      lastTee: 968,
      guestFeeCents: 9500,
      cartFeeCents: 2800,
      twilightMinute: 840,
      twilightFeeCents: 6000,
    },
    hours: [
      {
        id: "clubhouse",
        name: "Clubhouse",
        weekdayOpen: 390,
        weekdayClose: 1320,
        weekendOpen: 360,
        weekendClose: 1380,
        note: "Locker rooms open with the first tee time.",
      },
      {
        id: "pool",
        name: "Pool",
        weekdayOpen: 540,
        weekdayClose: 1200,
        weekendOpen: 480,
        weekendClose: 1200,
        note: "Lifeguard on duty from 10:00 AM.",
      },
      {
        id: "courts",
        name: "Courts",
        weekdayOpen: 420,
        weekdayClose: 1260,
        weekendOpen: 420,
        weekendClose: 1260,
        note: "Court lights are available after sunset.",
      },
      {
        id: "range",
        name: "Range",
        weekdayOpen: 390,
        weekdayClose: 1080,
        weekendOpen: 360,
        weekendClose: 1080,
        note: "Ball collection stops 30 minutes before close.",
      },
    ],
    servicePoints: pointNames.map((name, index) => ({
      id: `golf-point-${index + 1}`,
      name,
      open: [420, 660, 660, 600, 390, 390][index],
      close: [1050, 1260, 1380, 1140, 1080, 1110][index],
      accepting: true,
      capacity: [4, 6, 4, 3, 2, 2][index],
      targetMinutes: index === 1 ? 10 : 5,
      prepMinutes: [4, 13, 3, 5, 4, 2][index],
      robotIds: book.robots
        .filter(
          (robot) =>
            robot.group === "Service" &&
            robot.status === "Ready" &&
            robot.kind ===
              [
                "Beverage cart",
                "Food runner",
                "Beverage cart",
                "Pool and court runner",
                "Pro shop runner",
                "Bag shuttle",
              ][index],
        )
        .slice(0, index === 2 ? 0 : 1)
        .map((robot) => robot.id),
    })),
    integrations: [
      "Tee sheet",
      "Member accounts",
      "Card payments",
      "Handicap records",
      "Member app",
      "Fleet telemetry",
      "Weather station",
      "Course sensors",
      "Email delivery",
      "SMS delivery",
      "Club accounting",
    ].map((name, index) => ({
      id: `golf-integration-${index + 1}`,
      name,
      category: index < 4 ? "Club systems" : index < 8 ? "Fleet" : "Member services",
      description: [
        "Tee-time availability and player groups",
        "Member balances and account checks",
        "Entry fees and club purchases",
        "Playing handicaps for competitions",
        "Member requests and club announcements",
        "Robot availability and battery readings",
        "Weather observations for course operations",
        "Course-condition monitoring",
        "Club updates by email",
        "Urgent club messages",
        "Daily sales and fee summaries",
      ][index],
      configured: index < 9,
      endpoint: index < 9 ? `https://services.juniperdunes.example.com/${index + 1}` : "",
    })),
    notifications: [
      "Critical robot alerts",
      "Course pace",
      "Service delays",
      "Alcohol ID checks",
      "Tee-time changes",
      "Event entries",
      "Daily club summary",
    ].map((name, index) => ({
      id: `golf-notification-${index + 1}`,
      name,
      description: [
        "A robot requires immediate attention.",
        "A group exceeds its expected pace.",
        "A member delivery is running late.",
        "An order needs age verification.",
        "A group or tee time changes.",
        "Entries and payments change for an event.",
        "A summary of course and service activity.",
      ][index],
      enabled: index !== 6,
      email: index !== 2,
      app: true,
      sms: index === 0 || index === 3,
      roles: (
        [
          ["Robot technicians"],
          ["Starters", "Rangers"],
          ["Food and beverage"],
          ["Food and beverage"],
          ["Starters", "Head golf professional"],
          ["Head golf professional"],
          ["General manager"],
        ] as GolfStaffRole[][]
      )[index],
      thresholdMinutes: [0, 10, 5, 0, 0, 0, 0][index],
    })),
  };
}

export function readGolfAdmin(book: GolfBook): GolfAdminBook {
  return book.admin ?? createGolfAdminBook(book);
}
export function readGolfAlertSummary(book: GolfBook) {
  const alerts = readGolfAdmin(book).alerts;
  const open = alerts.filter((alert) => alert.status === "Open");
  const active = open.filter(
    (alert) => alert.snoozedUntil === null || alert.snoozedUntil <= golfNowMinute,
  );
  const acknowledged = alerts.filter((alert) => alert.status === "Acknowledged");
  const resolved = alerts.filter((alert) => alert.status === "Resolved");
  const times = alerts
    .filter((alert) => alert.acknowledgedMinute !== null)
    .map((alert) => alert.acknowledgedMinute! - alert.minute);
  return {
    open: open.length,
    activeOpen: active.length,
    snoozed: open.length - active.length,
    critical: active.filter((alert) => alert.severity === "Critical").length,
    warning: active.filter((alert) => alert.severity === "Warning").length,
    info: active.filter((alert) => alert.severity === "Info").length,
    acknowledged: acknowledged.length,
    resolved: resolved.length,
    unassigned: active.filter((alert) => alert.assigneeId === null).length,
    oldest: active.length ? Math.max(...active.map((alert) => golfNowMinute - alert.minute)) : 0,
    meanAcknowledgement: times.length
      ? times.reduce((sum, value) => sum + value, 0) / times.length
      : null,
  };
}
function commit(book: GolfBook, admin: GolfAdminBook, notice: string): GolfAdminChange {
  return { book: { ...book, admin }, notice };
}
const golfCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});
export const golfMoney = (cents: number) => golfCurrency.format(cents / 100);
export function golfDateLabel(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(value + "T12:00:00Z"));
}
export function golfHandicapStrokes(playingHandicap: number, strokeIndex: number) {
  const base = Math.floor(playingHandicap / 18);
  return base + (strokeIndex <= playingHandicap - base * 18 ? 1 : 0);
}
export function golfStableford(
  gross: number | null,
  par: number,
  handicap: number,
  strokeIndex: number,
) {
  return gross === null
    ? null
    : Math.max(0, 2 + par + golfHandicapStrokes(handicap, strokeIndex) - gross);
}
export function golfEventGroupStartMinute(
  event: Pick<GolfEvent, "start" | "firstTee" | "interval">,
  group: number,
) {
  return event.start === "Shotgun" ? event.firstTee : event.firstTee + group * event.interval;
}

export function golfEventHoleNumbers(event: Pick<GolfEvent, "holes" | "firstHole">) {
  const first = event.holes === 9 && event.firstHole === 10 ? 10 : 1;
  return Array.from({ length: event.holes }, (_, index) => first + index);
}
export function golfEventHandicapStrokes(
  entry: GolfEventEntry,
  event: Pick<GolfEvent, "holes" | "firstHole">,
  hole: number,
) {
  if (event.holes === 18)
    return golfHandicapStrokes(entry.playingHandicap, golfStrokeIndexes[hole - 1]);
  const indexes = golfEventHoleNumbers(event).map((number) => golfStrokeIndexes[number - 1]);
  const strokeIndex = [...indexes].sort((a, b) => a - b).indexOf(golfStrokeIndexes[hole - 1]) + 1;
  const allowance = Math.round(entry.playingHandicap / 2);
  const base = Math.floor(allowance / 9);
  return base + (strokeIndex <= allowance - base * 9 ? 1 : 0);
}
export function golfEntryResult(
  book: GolfBook,
  entry: GolfEventEntry,
  round: (9 | 18) | Pick<GolfEvent, "holes" | "firstHole"> = 18,
) {
  const event = typeof round === "number" ? { holes: round } : round;
  const numbers = golfEventHoleNumbers(event);
  const scores = numbers.map((hole) => entry.scores[hole - 1]);
  const through = scores.filter((score) => score !== null).length;
  const gross = scores.reduce<number>((sum, score) => sum + (score ?? 0), 0);
  const points = scores.reduce<number>((sum, score, index) => {
    const hole = numbers[index];
    return (
      sum +
      (score === null
        ? 0
        : Math.max(
            0,
            2 + book.holes[hole - 1].par + golfEventHandicapStrokes(entry, event, hole) - score,
          ))
    );
  }, 0);
  const net = scores.reduce<number>(
    (sum, score, index) =>
      sum + (score === null ? 0 : score - golfEventHandicapStrokes(entry, event, numbers[index])),
    0,
  );
  const par = scores.reduce<number>(
    (sum, score, index) => sum + (score === null ? 0 : book.holes[numbers[index] - 1].par),
    0,
  );
  return { through, gross, points, net, toPar: net - par, pace: points - through * 2 };
}
export function readGolfEventResults(book: GolfBook, event: GolfEvent) {
  const teamSize =
    event.format === "Four-person scramble" ? 4 : event.format === "Four-ball better ball" ? 2 : 1;
  const teams = Array.from({ length: Math.ceil(event.entries.length / teamSize) }, (_, index) =>
    event.entries.slice(index * teamSize, (index + 1) * teamSize),
  );
  const numbers = golfEventHoleNumbers(event);
  return teams
    .map((entries) => {
      const allowances = entries.map((entry) => entry.playingHandicap).sort((a, b) => a - b);
      const scramble = event.format === "Four-person scramble";
      const teamEntry = {
        ...entries[0],
        playingHandicap: Math.round(
          allowances.reduce((sum, value, index) => sum + value * [0.25, 0.2, 0.15, 0.1][index], 0),
        ),
      };
      let points = 0,
        net = 0,
        par = 0,
        through = 0;
      for (const hole of numbers) {
        const recorded = entries.filter((entry) => entry.scores[hole - 1] !== null);
        if (!recorded.length) continue;
        const nets = scramble
          ? [recorded[0].scores[hole - 1]! - golfEventHandicapStrokes(teamEntry, event, hole)]
          : recorded.map(
              (entry) => entry.scores[hole - 1]! - golfEventHandicapStrokes(entry, event, hole),
            );
        const score = Math.min(...nets);
        net += score;
        par += book.holes[hole - 1].par;
        points += Math.max(0, 2 + book.holes[hole - 1].par - score);
        through++;
      }
      return {
        id: entries[0].id,
        memberIds: entries.map((entry) => entry.memberId),
        points,
        net,
        through,
        toPar: net - par,
      };
    })
    .sort((a, b) =>
      event.format === "Stroke play" || event.format === "Four-person scramble"
        ? a.toPar - b.toPar
        : b.points - a.points,
    );
}
export function recordGolfEventScores(
  book: GolfBook,
  eventId: string,
  hole: number,
  scores: { entryId: string; gross: number }[],
): GolfAdminChange {
  const admin = readGolfAdmin(book);
  const event = admin.events.find((row) => row.id === eventId);
  if (!event || event.status !== "Live") throw new Error("Choose an event in play.");
  if (
    !golfEventHoleNumbers(event).includes(hole) ||
    !scores.length ||
    new Set(scores.map((row) => row.entryId)).size !== scores.length
  )
    throw new Error("Choose a hole and unique players.");
  if (
    scores.some(
      (score) =>
        !whole(score.gross, 1, 20) ||
        !event.entries.some((entry) => entry.id === score.entryId && !entry.posted),
    )
  )
    throw new Error("Enter whole gross strokes from 1 to 20 for unposted cards.");
  const next = {
    ...event,
    entries: event.entries.map((entry) => {
      const score = scores.find((row) => row.entryId === entry.id);
      return score
        ? {
            ...entry,
            scores: entry.scores.map((previous, index) =>
              index === hole - 1 ? score.gross : previous,
            ),
          }
        : entry;
    }),
  };
  return commit(
    book,
    { ...admin, events: admin.events.map((row) => (row.id === eventId ? next : row)) },
    `Hole ${hole} scores saved.`,
  );
}
export function postGolfEventCards(
  book: GolfBook,
  eventId: string,
  group: number,
): GolfAdminChange {
  const admin = readGolfAdmin(book);
  const event = admin.events.find((row) => row.id === eventId);
  const entries = event?.entries.filter((entry) => entry.group === group);
  if (
    !event ||
    !entries?.length ||
    entries.some((entry) => golfEntryResult(book, entry, event).through !== event.holes)
  )
    throw new Error("Record every hole before posting these cards.");
  return commit(
    book,
    {
      ...admin,
      events: admin.events.map((row) =>
        row.id === eventId
          ? {
              ...row,
              entries: row.entries.map((entry) =>
                entry.group === group ? { ...entry, posted: true } : entry,
              ),
            }
          : row,
      ),
    },
    `${entries.length} scorecards posted.`,
  );
}
export function saveGolfEvent(book: GolfBook, value: GolfEvent): GolfAdminChange {
  const admin = readGolfAdmin(book);
  const previous = admin.events.find((event) => event.id === value.id);
  if (
    !value.id ||
    !value.name.trim() ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value.date) ||
    !golfEventFormats.includes(value.format)
  )
    throw new Error("Enter a name, date and event format.");
  if (
    !whole(value.capacity, Math.max(1, value.entries.length), 144) ||
    !whole(value.feeCents, 0, 1000000) ||
    !whole(value.firstTee, 300, 1200) ||
    ![8, 10, 12].includes(value.interval) ||
    ![9, 18].includes(value.holes) ||
    (value.firstHole !== undefined && ![1, 10].includes(value.firstHole))
  )
    throw new Error("Check places, entry fee and tee times.");
  if (
    previous?.entries.some((entry) => entry.scores.some((score) => score !== null)) &&
    (previous.holes !== value.holes ||
      previous.firstHole !== value.firstHole ||
      previous.format !== value.format ||
      previous.tees !== value.tees)
  )
    throw new Error("Keep the recorded format, holes and tees once scores are in.");
  const event = { ...value, name: value.name.trim() };
  return commit(
    book,
    {
      ...admin,
      events: previous
        ? admin.events.map((row) => (row.id === event.id ? event : row))
        : [...admin.events, event],
    },
    previous ? "Event changes saved." : "Event created.",
  );
}
export function golfEventEntryState(event: GolfEvent): "Open" | "Full" | "Closed" {
  if (event.status === "Results") return "Closed";
  if (event.entries.length >= event.capacity) return "Full";
  return event.status === "Live" || event.entriesOpen ? "Open" : "Closed";
}

export function enterGolfEvent(
  book: GolfBook,
  eventId: string,
  memberId: string,
  entryId: string,
  suppliedHandicap?: number,
): GolfAdminChange {
  const admin = readGolfAdmin(book);
  const event = admin.events.find((row) => row.id === eventId);
  const member = readGolfClubMembers(book).find((row) => row.id === memberId);
  if (!event || event.status === "Results" || !member || member.status !== "Active")
    throw new Error("Choose an active member and current event.");
  if (!event.entriesOpen && event.status !== "Live")
    throw new Error("Entries are closed for this event.");
  if (event.entries.length >= event.capacity) throw new Error("This event is full.");
  if (event.entries.some((entry) => entry.memberId === memberId || entry.id === entryId))
    throw new Error("This member is already entered.");
  const handicap = member.handicap ?? suppliedHandicap;
  if (
    handicap === undefined ||
    !Number.isFinite(handicap) ||
    handicap < -10 ||
    handicap > 54 ||
    Math.abs(handicap * 10 - Math.round(handicap * 10)) > 1e-8
  )
    throw new Error(
      "Enter a handicap index from -10 to 54, to one decimal place, for this member.",
    );
  const entry: GolfEventEntry = {
    id: entryId,
    memberId,
    handicap,
    playingHandicap: Math.round(handicap * 1.1),
    group: Math.floor(event.entries.length / 4),
    scores: Array(18).fill(null),
    posted: false,
    paid: false,
  };
  return commit(
    book,
    {
      ...admin,
      events: admin.events.map((row) =>
        row.id === eventId ? { ...row, entries: [...row.entries, entry] } : row,
      ),
    },
    `${member.name} entered in ${event.name}.`,
  );
}
export function changeGolfAlert(
  book: GolfBook,
  id: string,
  action: "acknowledge" | "resolve" | "reopen" | "snooze" | "bring-back",
  reason = "",
): GolfAdminChange {
  const admin = readGolfAdmin(book);
  const alert = admin.alerts.find((row) => row.id === id);
  if (!alert) throw new Error("That alert is no longer available.");
  if (action === "resolve" && !reason.trim()) throw new Error("Record how the alert was handled.");
  const next: GolfAlert =
    action === "acknowledge"
      ? { ...alert, status: "Acknowledged", acknowledgedMinute: golfNowMinute, snoozedUntil: null }
      : action === "resolve"
        ? {
            ...alert,
            status: "Resolved",
            resolvedMinute: golfNowMinute,
            resolution: reason.trim(),
            snoozedUntil: null,
          }
        : action === "snooze"
          ? { ...alert, snoozedUntil: golfNowMinute + 30 }
          : action === "bring-back"
            ? { ...alert, snoozedUntil: null }
            : {
                ...alert,
                status: "Open",
                resolvedMinute: null,
                resolution: "",
                snoozedUntil: null,
              };
  return commit(
    book,
    { ...admin, alerts: admin.alerts.map((row) => (row.id === id ? next : row)) },
    action === "snooze"
      ? "Alert snoozed for 30 minutes."
      : action === "bring-back"
        ? "Alert returned to the open queue."
        : `Alert ${next.status.toLowerCase()}.`,
  );
}
export function assignGolfAlert(
  book: GolfBook,
  id: string,
  staffId: string | null,
): GolfAdminChange {
  const admin = readGolfAdmin(book);
  if (
    !admin.alerts.some((alert) => alert.id === id) ||
    (staffId && !admin.staff.some((staff) => staff.id === staffId && staff.active))
  )
    throw new Error("Choose an active member of staff.");
  return commit(
    book,
    {
      ...admin,
      alerts: admin.alerts.map((alert) =>
        alert.id === id ? { ...alert, assigneeId: staffId } : alert,
      ),
    },
    staffId ? "Alert assigned." : "Alert assignment cleared.",
  );
}
export function saveGolfClubProfile(book: GolfBook, profile: GolfClubProfile): GolfAdminChange {
  if (
    !profile.name.trim() ||
    !profile.address.trim() ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email) ||
    !whole(profile.founded, 1800, 2026)
  )
    throw new Error("Enter the club name, address, email and founding year.");
  try {
    const url = new URL(
      profile.website.includes("://") ? profile.website : `https://${profile.website}`,
    );
    if (!url.hostname.includes(".") || !["http:", "https:"].includes(url.protocol))
      throw new Error();
  } catch {
    throw new Error("Enter a complete club website.");
  }
  const admin = readGolfAdmin(book);
  return commit(
    book,
    {
      ...admin,
      profile: {
        ...profile,
        name: profile.name.trim(),
        address: profile.address.trim(),
        email: profile.email.trim(),
      },
    },
    "Club profile saved.",
  );
}
export function saveGolfCourseSetup(book: GolfBook, course: GolfCourseSetup): GolfAdminChange {
  if (
    !whole(course.teeInterval, 4, 20) ||
    !whole(course.firstTee, 300, 720) ||
    !whole(course.lastTee, course.firstTee + course.teeInterval, 1200) ||
    !whole(course.twilightMinute, course.firstTee, 1320) ||
    [course.guestFeeCents, course.cartFeeCents, course.twilightFeeCents].some(
      (value) => !whole(value, 0, 1000000),
    )
  )
    throw new Error("Check tee intervals, opening times and nonnegative fees.");
  const admin = readGolfAdmin(book);
  return commit(
    book,
    { ...admin, course: { ...course } },
    "Course settings saved. Existing tee bookings keep their times.",
  );
}
export function saveGolfHours(book: GolfBook, hours: GolfOpeningHours): GolfAdminChange {
  if (
    ![hours.weekdayOpen, hours.weekendOpen].every((minute) => whole(minute, 0, 1439)) ||
    !whole(hours.weekdayClose, hours.weekdayOpen + 1, 1440) ||
    !whole(hours.weekendClose, hours.weekendOpen + 1, 1440)
  )
    throw new Error("Closing time must be after opening time.");
  const admin = readGolfAdmin(book);
  if (!admin.hours.some((row) => row.id === hours.id))
    throw new Error("Choose an existing facility.");
  return commit(
    book,
    { ...admin, hours: admin.hours.map((row) => (row.id === hours.id ? { ...hours } : row)) },
    `${hours.name} hours saved.`,
  );
}
export function saveGolfStaff(book: GolfBook, staff: GolfAdminStaff): GolfAdminChange {
  const admin = readGolfAdmin(book);
  if (
    !staff.id ||
    !staff.name.trim() ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(staff.email) ||
    !golfStaffRoles.includes(staff.role)
  )
    throw new Error("Enter a staff name, email and club role.");
  if (
    admin.staff.some(
      (row) => row.id !== staff.id && row.email.toLowerCase() === staff.email.toLowerCase(),
    )
  )
    throw new Error("That staff email is already in the team.");
  const next = { ...staff, name: staff.name.trim(), email: staff.email.trim() };
  return commit(
    book,
    {
      ...admin,
      staff: admin.staff.some((row) => row.id === staff.id)
        ? admin.staff.map((row) => (row.id === staff.id ? next : row))
        : [...admin.staff, next],
    },
    "Staff record saved locally.",
  );
}
export function toggleGolfServicePoint(book: GolfBook, id: string): GolfAdminChange {
  const admin = readGolfAdmin(book);
  if (!admin.servicePoints.some((point) => point.id === id))
    throw new Error("Choose an existing service point.");
  return commit(
    book,
    {
      ...admin,
      servicePoints: admin.servicePoints.map((point) =>
        point.id === id ? { ...point, accepting: !point.accepting } : point,
      ),
    },
    "Service-point availability updated.",
  );
}
export function saveGolfServicePoint(book: GolfBook, point: GolfServicePoint): GolfAdminChange {
  const admin = readGolfAdmin(book);
  if (
    !admin.servicePoints.some((row) => row.id === point.id) ||
    !whole(point.open, 0, 1439) ||
    !whole(point.close, point.open + 1, 1440) ||
    !whole(point.capacity, 1, 30) ||
    !whole(point.targetMinutes, 1, 60)
  )
    throw new Error("Check service hours, order capacity and prep target.");
  if (
    new Set(point.robotIds).size !== point.robotIds.length ||
    point.robotIds.some(
      (id) => !book.robots.some((robot) => robot.id === id && robot.group === "Service"),
    )
  )
    throw new Error("Choose unique service robots.");
  return commit(
    book,
    {
      ...admin,
      servicePoints: admin.servicePoints.map((row) => (row.id === point.id ? { ...point } : row)),
    },
    "Service-point settings saved.",
  );
}
export function saveGolfIntegration(book: GolfBook, integration: GolfIntegration): GolfAdminChange {
  const admin = readGolfAdmin(book);
  if (!admin.integrations.some((row) => row.id === integration.id))
    throw new Error("Choose an existing service.");
  if (integration.configured) {
    try {
      const url = new URL(integration.endpoint);
      if (url.protocol !== "https:" || !url.hostname || url.username || url.password)
        throw new Error();
    } catch {
      throw new Error("Enter an HTTPS endpoint without embedded credentials.");
    }
  }
  return commit(
    book,
    {
      ...admin,
      integrations: admin.integrations.map((row) =>
        row.id === integration.id ? { ...integration } : row,
      ),
    },
    "Local integration configuration saved.",
  );
}
export function saveGolfNotification(
  book: GolfBook,
  notification: GolfNotification,
): GolfAdminChange {
  const admin = readGolfAdmin(book);
  if (
    !admin.notifications.some((row) => row.id === notification.id) ||
    !whole(notification.thresholdMinutes, 0, 120) ||
    (!notification.app && !notification.sms && !notification.email)
  )
    throw new Error(
      "Choose at least one notification channel and a threshold from 0 to 120 minutes.",
    );
  return commit(
    book,
    {
      ...admin,
      notifications: admin.notifications.map((row) =>
        row.id === notification.id ? { ...notification } : row,
      ),
    },
    "Notification rule saved.",
  );
}
