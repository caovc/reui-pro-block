import { invoiceDaySpan, invoiceShift } from "./grid-advanced-invoice-manager-model.ts";
import { closed, weighted, deskTeam, type Stage, type Touch } from "./pipeline-record-model.ts";

export const today = "2026-06-18";
export type DeskLine = { name: string; term: string; qty: number; price: number; discount: number };
export type Message = { kind: Touch; date: string; time: string; body: string; from: string };
export type Account = { company: string; contact: string; title: string; segment: string };
export type DeskDeal = {
  id: string;
  account: Account;
  plan: string;
  stage: Stage;
  since: string;
  close: string;
  created: string;
  owner: string;
  followers: string[];
  lines: DeskLine[];
  next: string;
  source: string;
  messages: Message[];
};
const seeds: [string, string, string, string, Stage, number, string, number, number][] = [
  [
    "Brightwave Media",
    "Priya Raman",
    "Head of Marketing",
    "Pro Annual, 45 seats",
    "Negotiation",
    47700,
    "06-28",
    2,
    0,
  ],
  [
    "Cobalt Logistics",
    "Elliot Shaw",
    "VP Operations",
    "Enterprise Renewal",
    "Proposal",
    144480,
    "07-15",
    9,
    0,
  ],
  [
    "Orbit Software",
    "Riley Moss",
    "Design Director",
    "Growth Plan, 30 seats",
    "Discovery",
    21600,
    "08-03",
    19,
    0,
  ],
  [
    "Vertex Health",
    "Dana Ortiz",
    "Director, IT",
    "Pro Annual, 60 seats",
    "Qualified",
    63000,
    "09-10",
    6,
    2,
  ],
  [
    "Meridian Retail",
    "Hana Kim",
    "VP Sales",
    "Enterprise Pilot, 80 seats",
    "Negotiation",
    91100,
    "06-30",
    17,
    3,
  ],
  [
    "Ridgeline Energy",
    "Ben Turner",
    "Operations Lead",
    "Field Ops Add-on",
    "Proposal",
    12000,
    "07-22",
    4,
    0,
  ],
  [
    "Atlas Freight",
    "Amelia Brooks",
    "Operations Lead",
    "Expansion, 40 seats",
    "Closed Won",
    28800,
    "06-12",
    6,
    4,
  ],
  [
    "Summit Financial",
    "Sam Moore",
    "CFO",
    "Pro Annual, 25 seats",
    "Closed Lost",
    22500,
    "06-05",
    13,
    0,
  ],
  [
    "Harbor Point Clinics",
    "Mia Hart",
    "Program Lead",
    "Growth Plan, 50 seats",
    "Discovery",
    29500,
    "08-20",
    4,
    1,
  ],
];
export const accounts = seeds.map(([company, contact, title], index) => ({
  company,
  contact,
  title,
  segment: ["Mid-market", "Enterprise", "Growth"][index % 3],
}));
const opening: Message[] = [
  {
    from: deskTeam[0],
    kind: "Email",
    date: "Jun 12",
    time: "2:30 PM",
    body: "Here is the proposal for 45 Pro seats with guided onboarding. Can we review it together on Thursday?",
  },
  {
    from: accounts[0].contact,
    kind: "Email",
    date: "Jun 15",
    time: "9:12 AM",
    body: "Our security team needs single sign-on. Could you include SSO in the order?",
  },
  {
    from: deskTeam[0],
    kind: "Call",
    date: "Jun 15",
    time: "11:40 AM",
    body: "Pricing conversation, 25 min. Agreed on a 12% discount for orders signed by June 28.",
  },
  {
    from: deskTeam[1],
    kind: "Note",
    date: "Jun 17",
    time: "4:18 PM",
    body: "Any discount above 12% would require a two-year term.",
  },
  {
    from: accounts[0].contact,
    kind: "Email",
    date: "Today",
    time: "9:41 AM",
    body: "Legal returned the redlines. The renewal notice clause is our last open question.",
  },
  {
    from: deskTeam[0],
    kind: "Email",
    date: "Today",
    time: "10:02 AM",
    body: "Thanks. I’ll include SSO and have a revised order form ready by 4 PM.",
  },
];
const initialLines: DeskLine[] = [
  { name: "Pro Plan", term: "Annual, per seat", qty: 45, price: 100000, discount: 1200 },
  { name: "SSO Add-on", term: "Annual, per seat", qty: 45, price: 8000, discount: 0 },
  { name: "Guided Onboarding", term: "One time, 6 weeks", qty: 1, price: 450000, discount: 0 },
];
export function setupDesk(): DeskDeal[] {
  return seeds.map(([, , , plan, stage, total, close, days, rep], i) => ({
    id: "DEAL-" + (4821 - i),
    account: accounts[i],
    plan,
    stage,
    owner: deskTeam[rep],
    since: invoiceShift(today, -days),
    close: "2026-" + close,
    created: "2026-05-" + String(8 + i).padStart(2, "0"),
    followers: [deskTeam[0], deskTeam[1], deskTeam[2]],
    lines:
      i === 0
        ? initialLines
        : [{ name: plan, term: "Annual", qty: 1, price: total * 100, discount: 0 }],
    next: closed(stage)
      ? "No follow-up scheduled"
      : i === 0
        ? "Send revised order form"
        : "Schedule a review with " + accounts[i].contact,
    source: ["Inbound", "Partner", "Outbound"][i % 3],
    messages:
      i === 0
        ? opening
        : [
            {
              kind: "Note",
              date: [
                "Today",
                "Jun 17",
                "May 30",
                "Jun 13",
                "Jun 16",
                "Jun 15",
                "Jun 12",
                "Jun 5",
                "Jun 17",
              ][i],
              time: "9:30 AM",
              body: "Reviewed " + plan + " with " + accounts[i].contact + ".",
              from: deskTeam[rep],
            },
          ],
  }));
}

export function priceLine(line: DeskLine) {
  const gross = line.qty * line.price;
  const saving =
    Math.floor(gross / 10000) * line.discount +
    Math.round(((gross % 10000) * line.discount) / 10000);
  return { saving, total: gross - saving };
}
export function totals(deal: DeskDeal) {
  return deal.lines.reduce(
    (sum, line) => {
      const { saving, total } = priceLine(line);
      return { total: sum.total + total, saving: sum.saving + saving };
    },
    { total: 0, saving: 0 },
  );
}
export function changeStage(deal: DeskDeal, stage: Stage): DeskDeal {
  if (deal.stage === stage) return deal;
  return { ...deal, stage, since: today, close: closed(stage) ? today : deal.close };
}
export function age(deal: DeskDeal) {
  return invoiceDaySpan(deal.since, today);
}
export function stale(deal: DeskDeal) {
  return !closed(deal.stage) && age(deal) >= 14;
}
export function post(deal: DeskDeal, kind: Touch, text: string, time: string): DeskDeal {
  const body = text.trim();
  if (!body || body.length > 2000) return deal;
  return {
    ...deal,
    messages: [...deal.messages, { date: "Today", time, kind, body, from: deskTeam[0] }],
  };
}
export function follow(deal: DeskDeal): DeskDeal {
  const person = deskTeam[0];
  return {
    ...deal,
    followers: deal.followers.includes(person)
      ? deal.followers.filter((name) => name !== person)
      : [person, ...deal.followers],
  };
}
export function amountCents(input: string) {
  const match = /^(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match) return null;
  const cents =
    Number(match[1].replaceAll(",", "")) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return cents > 0 && cents <= 9999999999 ? cents : null;
}
export function createDeskDeal(
  id: string,
  account: Account,
  plan: string,
  cents: number,
): DeskDeal {
  return {
    id,
    account,
    plan: plan.trim(),
    stage: "Qualified",
    since: today,
    close: "2026-07-18",
    created: today,
    owner: deskTeam[0],
    followers: [deskTeam[0]],
    source: "Inbound",
    lines: [{ name: plan.trim(), term: "Annual", qty: 1, price: cents, discount: 0 }],
    next: "Schedule discovery",
    messages: [],
  };
}
export function filterDesk(rows: DeskDeal[], stage: Stage | "All Stages", query: string) {
  const lookup = query.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (stage === "All Stages" || stage === row.stage) &&
      [row.account.company, row.plan, row.account.contact, row.id, row.owner].some((value) =>
        value.toLowerCase().includes(lookup),
      ),
  );
}

export function ownerBook(deals: DeskDeal[], deal: DeskDeal) {
  const owned = deals.filter((row) => row.owner === deal.owner);
  const current = owned.filter((row) => !closed(row.stage));
  return {
    count: current.length,
    total: current.reduce((sum, row) => sum + totals(row).total, 0),
    weighted: current.reduce((sum, row) => sum + weighted(totals(row).total, row.stage), 0),
    others: owned
      .filter((row) => row.id !== deal.id)
      .sort((a, b) => Number(closed(a.stage)) - Number(closed(b.stage)) || age(b) - age(a)),
  };
}
