import { invoiceShift } from "./grid-advanced-invoice-manager-model.ts";
import { deskTeam, type Stage } from "./pipeline-record-model.ts";
export const anchor = "2026-07-13";
export const reps = [
  deskTeam[0],
  deskTeam[3],
  deskTeam[4],
  deskTeam[1],
  deskTeam[5],
  deskTeam[2],
  "Unassigned",
];
export const accountList = [
  ["Brightwave Media", "BRW", "Priya Raman", 0],
  ["Cobalt Logistics", "CBL", "Elliot Shaw", 2],
  ["Orbit Software", "ORB", "Riley Moss", 1],
  ["Apex Manufacturing", "APX", "Jordan Lee", 4],
  ["Vertex Health", "VTX", "Dana Ortiz", 3],
  ["Meridian Retail", "MRD", "Hana Kim", 1],
  ["Atlas Freight", "ATF", "Amelia Brooks", 2],
  ["Ridgeline Energy", "RDG", "Ben Turner", 0],
  ["Cedar & Co", "CDR", "Theo Hall", 5],
  ["Quanta Devices", "QNT", "Carla Wu", 4],
  ["Summit Financial", "SMF", "Sam Moore", 0],
  ["Northstar Clinics", "NSC", "Mia Hart", 1],
  ["Larkspur Retail", "LKR", "Elena Park", 1],
] as const;
export const calls = ["Not called", "Pipeline", "Best case", "Commit", "Omit"] as const;
export type Call = (typeof calls)[number];
export const temps = ["Cold", "Warm", "Hot"] as const;
export const motions = ["New logo", "Renewal", "Expansion"] as const;
export const sources = ["Inbound", "Outbound", "Partner"] as const;
export const actions = ["Call", "Email", "Meeting", "Demo", "Task", "On-site", "Review"] as const;
export type Opportunity = {
  id: string;
  title: string;
  account: string;
  owner: string;
  stage: Stage;
  amount: number;
  confidence: number;
  forecast: Call;
  priority: (typeof temps)[number];
  motion: (typeof motions)[number];
  source: (typeof sources)[number];
  note: string;
  opened: string;
  close: string;
  original: string;
  updated: string;
  last: string;
  locked: boolean;
  next: string;
  due: string;
  time: string;
  kind: (typeof actions)[number];
  minutes: number;
};
export const defaultChance: Record<Stage, number> = {
  Qualified: 20,
  Discovery: 35,
  Proposal: 55,
  Negotiation: 75,
  "Closed Won": 100,
  "Closed Lost": 0,
};
export function blankDeal(id: string): Opportunity {
  return {
    id,
    title: "",
    account: accountList[0][0],
    owner: "Unassigned",
    stage: "Qualified",
    amount: 0,
    confidence: 20,
    forecast: "Not called",
    priority: "Warm",
    motion: "New logo",
    source: "Inbound",
    note: "",
    opened: anchor,
    close: invoiceShift(anchor, 45),
    original: "",
    updated: anchor,
    last: anchor,
    locked: false,
    next: "",
    due: "",
    kind: "Call",
    time: "10:00",
    minutes: 30,
  };
}
type Seed = [
  account: number,
  title: string,
  amount: number,
  deadline: number,
  owner: number,
  call: Call,
  next: string,
  due: number,
  kind?: (typeof actions)[number],
  dateTime?: string,
  confidence?: number,
  shift?: number,
  inactive?: number,
  cycle?: number,
];
const qualified: Seed[] = [
  [
    0,
    "Media team, 20 seats",
    21000,
    930,
    5,
    "Not called",
    "Discovery call",
    714,
    "Call",
    "14:00",
    20,
    0,
    3,
    90,
  ],
  [
    1,
    "Warehouse module",
    18000,
    1030,
    1,
    "Pipeline",
    "Scoping call",
    703,
    "Call",
    "15:00",
    20,
    0,
    2,
    120,
  ],
  [2, "API overage plan", 12000, 930, 4, "Pipeline", "Send usage report", 802, "Email"],
  [4, "Compliance add-on", 9000, 930, 5, "Pipeline", "Compliance scoping", 807, "Call", "15:00"],
  [
    5,
    "Onboarding services",
    18000,
    930,
    1,
    "Pipeline",
    "Rollout planning",
    709,
    "Call",
    "11:00",
    20,
    0,
    16,
  ],
  [6, "Route optimizer", 15600, 831, 2, "Omit", "Chase new champion", 707, "Task", "", 20, 0, 20],
  [8, "Pro Annual, 12 seats", 12960, 814, 5, "Not called", "Intro call", 717, "Call", "10:30"],
  [8, "Client portal add-on", 4800, 930, 6, "Omit", "", 0],
  [9, "Hardware kits", 6000, 831, 6, "Omit", "", 0],
  [10, "Compliance add-on", 9000, 930, 6, "Not called", "", 0],
];
const discovery: Seed[] = [
  [
    1,
    "Fleet analytics, 80 seats",
    38400,
    930,
    2,
    "Pipeline",
    "Fleet ops site visit",
    720,
    "On-site",
    "",
    35,
    0,
    4,
    100,
  ],
  [
    2,
    "Seat expansion, 40 seats",
    19200,
    831,
    1,
    "Pipeline",
    "Admin console demo",
    721,
    "Demo",
    "13:00",
  ],
  [
    3,
    "Enterprise Plan renewal",
    156000,
    930,
    4,
    "Pipeline",
    "Renewal kickoff",
    722,
    "Meeting",
    "10:00",
    50,
    0,
    12,
  ],
  [
    4,
    "Pro Annual, 60 seats",
    61200,
    831,
    3,
    "Pipeline",
    "Clinical workflow demo",
    714,
    "Demo",
    "10:30",
  ],
  [
    5,
    "Loss prevention module",
    42000,
    1030,
    4,
    "Pipeline",
    "Saturday store walk",
    725,
    "Meeting",
    "11:00",
  ],
  [
    7,
    "Sustainability reporting",
    36000,
    930,
    4,
    "Pipeline",
    "Field site demo",
    718,
    "Demo",
    "10:00",
  ],
  [9, "Firmware support plan", 8400, 831, 4, "Pipeline", "Firmware release check", 726, "Task"],
  [
    10,
    "Pro Annual, 80 seats",
    86400,
    831,
    0,
    "Best case",
    "Security questionnaire",
    715,
    "Meeting",
    "09:00",
  ],
  [11, "Telehealth add-on", 7200, 831, 1, "Pipeline", "Saturday clinic demo", 801, "Demo", "10:00"],
];
const proposal: Seed[] = [
  [0, "Onboarding services", 6000, 731, 0, "Best case", "Send SOW", 716, "Email", "", 55, 0, 1, 30],
  [
    1,
    "EU region add-on",
    24000,
    831,
    2,
    "Best case",
    "Weekend failover drill",
    725,
    "Demo",
    "10:00",
  ],
  [2, "Growth Plan renewal", 36000, 731, 1, "Best case", "Renewal check-in", 716, "Call", "09:30"],
  [
    3,
    "Plant floor tablets, 120 seats",
    57600,
    814,
    4,
    "Best case",
    "Shutdown walkthrough",
    718,
    "On-site",
  ],
  [
    5,
    "Enterprise Plan, 250 seats",
    210000,
    930,
    1,
    "Best case",
    "Exec sponsor review",
    723,
    "Meeting",
    "14:00",
  ],
  [
    6,
    "Seat expansion, 25 seats",
    12000,
    814,
    2,
    "Best case",
    "Seat count review",
    717,
    "Call",
    "13:00",
  ],
  [7, "Onboarding services", 24000, 731, 0, "Best case", "Send onboarding quote", 717, "Email"],
  [
    9,
    "Pro Annual, 30 seats",
    32400,
    731,
    4,
    "Best case",
    "Proposal walkthrough",
    713,
    "Call",
    "14:30",
  ],
];
const negotiation: Seed[] = [
  [
    0,
    "Growth Plan, 60 seats",
    57600,
    731,
    0,
    "Commit",
    "Pricing review",
    714,
    "Meeting",
    "10:00",
    75,
    14,
  ],
  [
    1,
    "Enterprise Plan renewal",
    132000,
    731,
    2,
    "Commit",
    "Renewal terms",
    713,
    "Meeting",
    "15:00",
    75,
    0,
    1,
    90,
  ],
  [2, "SSO add-on", 7200, 724, 1, "Commit", "Send security docs", 715, "Email", "", 75, 7],
  [3, "Premium support", 14400, 710, 4, "Commit", "Re-date close", 713, "Call", "10:00", 75, 10],
  [4, "Pilot, 15 seats", 7200, 715, 3, "Commit", "Send order form", 713, "Task", "", 75, 5],
  [6, "Growth Plan renewal", 30000, 731, 2, "Commit", "Renewal call", 716, "Call", "09:45"],
  [
    7,
    "Enterprise Plan, 180 seats",
    172800,
    731,
    0,
    "Commit",
    "Legal redlines",
    720,
    "Review",
    "",
    60,
    30,
  ],
  [
    11,
    "Pro Annual, 25 seats",
    27000,
    710,
    1,
    "Best case",
    "Re-date close",
    710,
    "Call",
    "14:00",
    40,
    14,
    6,
  ],
];
const won: Seed[] = [
  [0, "Pilot, 10 seats", 4800, 705, 0, "Commit", "", 0],
  [1, "Support upgrade", 9600, 708, 2, "Commit", "", 0],
  [2, "Reporting tools", 7200, 703, 1, "Commit", "", 0],
  [3, "Quality module", 21000, 709, 4, "Commit", "", 0],
  [5, "Storefront pilot", 10800, 701, 1, "Commit", "", 0],
  [6, "Dispatch add-on", 8400, 710, 2, "Commit", "", 0],
  [7, "Field ops pilot", 6000, 702, 0, "Commit", "", 0],
  [11, "Sandbox tier", 7200, 701, 1, "Commit", "", 0],
];
const lost: Seed[] = [
  [1, "Driver app, 150 seats", 54000, 706, 2, "Omit", "", 0],
  [3, "Onboarding kit", 12000, 706, 4, "Omit", "", 0],
  [4, "Data residency", 12000, 707, 3, "Omit", "", 0],
  [8, "Starter, 5 seats", 2400, 708, 5, "Omit", "", 0],
  [10, "Support contract", 7400, 703, 0, "Omit", "", 0],
];
function day(value: number) {
  return value
    ? "2026-" +
        String(Math.floor(value / 100)).padStart(2, "0") +
        "-" +
        String(value % 100).padStart(2, "0")
    : "";
}
export function startPipeline(forecast: boolean): Opportunity[] {
  const groups: [Stage, Seed[]][] = [
    ["Qualified", qualified],
    ["Discovery", discovery],
    ["Proposal", proposal],
    ["Negotiation", negotiation],
    ["Closed Won", won],
    ["Closed Lost", lost],
  ];
  const selected = [
    [0, 6, 9, 1, 2, 5, 8],
    [2, 3, 7],
    [3, 4],
    [0, 1, 2, 6, 7],
    [0, 3, 5],
    [0, 2, 3],
  ];
  return groups.flatMap(([stage, items], group) =>
    (forecast ? selected[group] : items.map((_, i) => i)).map((i) => {
      const [
        index,
        title,
        amount,
        close,
        rep,
        call,
        next,
        due,
        kind = "Call",
        time = "",
        chance,
        shift = 0,
        inactive = 3,
        cycle = 60,
      ] = items[i];
      const [account, , contact] = accountList[forecast && index === 5 ? 12 : index];
      const locked = group >= 4;
      const id = "DEAL-" + (4903 + group * 20 + i);
      const when = day(close);
      return {
        ...blankDeal(id),
        title,
        stage,
        account,
        owner: reps[rep],
        amount,
        confidence: chance ?? defaultChance[stage],
        forecast: !forecast && call === "Omit" && !locked && index !== 6 ? "Not called" : call,
        priority: (stage === "Negotiation" || amount > 175000
          ? "Hot"
          : stage === "Qualified" && index !== 0 && index !== 8
            ? "Cold"
            : "Warm") as Opportunity["priority"],
        opened: invoiceShift(when, -(cycle === 60 && when > "2026-08-31" ? 90 : cycle)),
        close: when,
        original: shift ? invoiceShift(when, -shift) : "",
        last: locked ? when : invoiceShift(anchor, -inactive),
        updated: locked ? when : invoiceShift(anchor, -inactive),
        next,
        due: day(due),
        kind,
        time,
        minutes: time ? 30 : kind === "Review" ? 7200 : kind === "On-site" ? 2880 : 1440,
        locked,
        note: locked
          ? stage === "Closed Won"
            ? "Order form countersigned"
            : "Lost to a competitor"
          : "Qualified with " + contact + ".",
      };
    }),
  );
}
export const coreColumns = [
  "Deal",
  "Stage",
  "Amount",
  "Confidence",
  "Close date",
  "Owner",
] as const;
export const forecastColumns = [
  "Deal",
  "Account",
  "Stage",
  "Forecast",
  "Won",
  "Commit",
  "Best case",
  "Pipeline",
  "Close date",
] as const;
