import type { TravelOrder } from "./overview-travel-model.ts";

// Demonstration bookings as of Oct 19. All totals are calculated from item
// prices, guests, rooms and fulfilled lines. Example addresses never leave the tab.
const sample: [string, number, number, number, number, number, TravelOrder["payment"], boolean?][] =
  [
    ["Mira Stone", 0, 2, 2, 1, 0, "unpaid"],
    ["Lukas Brandt", 2, 1, 4, 2, 0, "unpaid"],
    ["Leo Grant", 3, 2, 2, 1, 1, "deposit"],
    ["Sana Qureshi", 1, 0, 3, 2, 2, "paid"],
    ["Theo Park", 0, 1, 2, 1, 1, "deposit"],
    ["Nora Vale", 4, 0, 1, 1, 0, "deposit"],
    ["Alex Johnson", 2, 2, 2, 1, 0, "unpaid", true],
    ["Sarah Chen", 0, 0, 4, 2, 3, "paid"],
    ["Michael Rodriguez", 3, 1, 3, 2, 2, "paid"],
    ["Priya Patel", 1, 0, 2, 1, 3, "paid"],
    ["Eric Wu", 2, 2, 2, 1, 3, "deposit"],
    ["Jo Marks", 4, 0, 2, 1, 3, "paid"],
    ["Elijah Morgan", 0, 2, 6, 3, 3, "deposit"],
    ["Toni Lowe", 3, 0, 2, 1, 0, "unpaid"],
    ["Ana Vale", 4, 1, 4, 2, 2, "deposit"],
    ["Luis Kim", 2, 0, 2, 1, 1, "deposit"],
    ["Rey Ellis", 1, 2, 2, 1, 4, "paid"],
    ["Lukas Brandt", 0, 1, 2, 1, 3, "paid"],
    ["Lionel Cook", 3, 1, 2, 1, 1, "deposit"],
    ["Jen Park", 4, 0, 3, 2, 0, "unpaid"],
    ["Ari Lane", 2, 1, 2, 1, 3, "paid"],
    ["Jordan Silva", 1, 1, 3, 2, 0, "unpaid", true],
    ["Priya Patel", 0, 0, 3, 2, 3, "paid"],
    ["Ava Cho", 2, 0, 4, 2, 0, "unpaid"],
  ];
export const initialOrders: TravelOrder[] = sample.map(
  ([name, trip, tier, travelers, rooms, count, payment, cancelled = false], index) => ({
    id: "ORD-" + (4128 - index),
    name,
    email: name.toLowerCase().replaceAll(" ", ".") + "@bricklane.example",
    trip,
    tier,
    travelers,
    rooms,
    issued: Array.from({ length: count }, (_, index) => index),
    payment,
    cancelled,
  }),
);

export type Task = {
  id: number;
  label: string;
  due: string;
  owner: string;
  trip: number;
  done: boolean;
};
export const tasks: Task[] = [
  {
    id: 1,
    label: "Confirm ski pass pickup with the Sölden office",
    due: "Overdue",
    owner: "Oli Hart",
    trip: 1,
    done: false,
  },
  {
    id: 2,
    label: "Send the Austin rooming list to the hotel",
    due: "Today",
    owner: "Nina Shah",
    trip: 0,
    done: false,
  },
  {
    id: 3,
    label: "Chase the deposit on ORD-4128",
    due: "Today",
    owner: "Eva Wu",
    trip: 0,
    done: false,
  },
  {
    id: 4,
    label: "Book circuit shuttles for race day",
    due: "Tomorrow",
    owner: "Kai Tan",
    trip: 0,
    done: false,
  },
  {
    id: 5,
    label: "Release 6 unsold rooms in Turin",
    due: "In 3 days",
    owner: "Nina Shah",
    trip: 2,
    done: false,
  },
  {
    id: 6,
    label: "Upload Abu Dhabi e-tickets to the portal",
    due: "Today",
    owner: "Oli Hart",
    trip: 3,
    done: true,
  },
];
