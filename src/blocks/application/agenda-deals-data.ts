import { categories, owners, type Deal, type DealData } from "./agenda-deals-model.ts";
import { dateKey, dayMs, monthDate } from "./agenda-model.ts";

const conditions = [
  "Borrower resolution",
  "Insurance binder",
  "Beneficial ownership",
  "Collateral schedule",
  "Credit approval",
  "Counsel opinion",
  "Facility signatures",
  "Final funding notice",
  "Exception sign-off",
];
function checks(passed: number, total: number, failed = 0) {
  return conditions.slice(0, total).map((label, index) => ({
    id: "condition-" + index,
    label,
    done: index < passed,
    failed: index >= passed && index < passed + failed,
  }));
}

// Local fictional deals. An owner can be filtered even when also listed as a guest.
const team = [
  ...owners.map((owner) => owner.title),
  "Jules Ford",
  "Kit Howard",
  "Laura Shaw",
  "Rhea Shah",
  "Peter Lake",
  "Trudy Diaz",
  "Sol Cruz",
  "Ari Lynn",
];
type Fixture = Partial<Omit<DealData, "review" | "category" | "ownerId" | "counterparty">> & {
  review?: Partial<DealData["review"]>;
};
function appointment(
  id: string,
  title: string,
  category: string,
  counterparty: string,
  ownerId: string,
  day: number,
  slot: [hour: number, minute: number, duration: number] | null,
  details: Fixture = {},
): Deal {
  const start = monthDate(1, day, slot?.[0], slot?.[1]);
  const end = new Date(start.getTime() + (slot ? slot[2] * 60000 : dayMs));
  const { review, ...metadata } = details;
  return {
    id,
    title,
    start,
    end,
    allDay: !slot,
    color: categories.find((item) => item.id === category)?.color,
    data: {
      category,
      counterparty,
      ownerId,
      dueDate: dateKey(start),
      reference: "",
      stage: "",
      status: "",
      priority: "none",
      obligation: "",
      workstream: "None",
      room: "",
      note: "",
      ...metadata,
      review: review && { attendees: [], comments: 0, ...review },
    },
  };
}

export function seedDeals(): Deal[] {
  const shoreline = "Shoreline Logistics";
  const gable = "Gable Row Residences";
  const medical = "Fernwick Medical";
  const storage = "Alder Cold Storage";
  return [
    appointment(
      "term-loan",
      "Shoreline Logistics (Term Loan)",
      "Deal Closing",
      shoreline,
      "sofia",
      12,
      null,
      {
        reference: "LN-46120",
        workstream: "Tasks",
        stage: "5 - Closing",
        status: "Ready to fund",
        obligation: "Funding conditions",
        priority: "high",
        review: {
          attendees: ["Sofia Reed", "Eli Morgan", "Maya Ellis"],
          comments: 24,
          checks: checks(7, 8),
          source: { clause: "3.1 Credit Agreement", date: "2025-11-18" },
        },
      },
    ),
    appointment("data-room", "Share Gable Row data room", "Task", gable, "maya", 14, null, {
      workstream: "Deal Pipeline",
      stage: "1 - Origination",
      review: { checks: checks(1, 5), comments: 2 },
    }),
    appointment(
      "insurance",
      "Fernwick Medical insurance certificates",
      "Compliance",
      medical,
      "iris",
      15,
      null,
      {
        workstream: "Deliverables",
        obligation: "Property insurance",
        priority: "high",
        review: {
          checks: checks(4, 9, 1),
          comments: 8,
          source: { clause: "6.2 Insurance schedule", date: "2025-12-04" },
        },
      },
    ),
    appointment(
      "funding",
      "Funding Conditions Review",
      "Compliance",
      shoreline,
      "noah",
      12,
      [9, 0, 90],
      {
        workstream: "Deliverables",
        obligation: "Counsel sign-off",
        review: { checks: checks(5, 6), comments: 5, attendees: team.slice(0, 3) },
      },
    ),
    appointment(
      "standup",
      "Weekly Credit Standup",
      "Meeting",
      "Internal",
      "owen",
      12,
      [13, 0, 60],
      {
        room: "Room 12",
        review: { attendees: team.slice(0, 6) },
      },
    ),
    appointment("intro", "Introductory Call", "Call", gable, "maya", 13, [10, 0, 60], {
      stage: "1 - Origination",
      room: "Birch",
      review: { attendees: team.slice(0, 2) },
    }),
    appointment("terms", "Alder Terms Review", "Call", storage, "eli", 13, [10, 30, 90], {
      stage: "2 - Assessment",
      review: { attendees: team.slice(3, 6) },
    }),
    appointment("follow-up", "Certificate Follow-up", "Email", medical, "iris", 14, [9, 0, 60], {
      obligation: "Proof of coverage",
      dueDate: "2026-01-15",
    }),
    appointment("visit", "Site Visit Debrief", "Call", storage, "owen", 14, [15, 0, 105], {
      room: "East line",
      review: { attendees: ["Owen Hart", "Iris Chen"] },
    }),
    appointment("watchlist", "Watchlist Prep", "Task", "Internal", "noah", 15, [10, 0, 75], {
      workstream: "Tasks",
      review: { checks: checks(3, 6) },
    }),
    appointment("portfolio", "Portfolio Review", "Meeting", "Internal", "owen", 15, [13, 30, 120], {
      room: "Cedar",
      review: { attendees: team },
    }),
    appointment("kickoff", "Gable Row Kickoff", "Meeting", gable, "maya", 16, [9, 0, 75], {
      review: { attendees: team.slice(0, 6) },
    }),
    appointment(
      "closing",
      "Closing Document Follow-up",
      "Email",
      "Willow Lane Retail",
      "eli",
      16,
      [11, 30, 75],
      {
        review: { attendees: team.slice(1, 8) },
      },
    ),
    appointment(
      "handoff",
      "Servicing Handover",
      "Compliance",
      shoreline,
      "sofia",
      16,
      [15, 0, 75],
      {
        workstream: "Deliverables",
        stage: "6 - Servicing",
        review: { checks: checks(2, 4), attendees: team.slice(3, 5) },
      },
    ),
  ];
}
