import { checkAddresses } from "./members-people-model.ts";

export const trips = [
  {
    name: "Grand Prix Weekend",
    country: "United States",
    city: "Austin",
    date: "Oct 23 to 25",
    days: 4,
    ticket: "3 day race pass",
    nights: 3,
    room: 1290,
    transfer: 240,
    tiers: [420, 890, 2400],
    lounge: 1450,
  },
  {
    name: "Alpine Ski Opener",
    country: "Austria",
    city: "Sölden",
    date: "Oct 24 to 25",
    days: 5,
    ticket: "2 day ski pass",
    nights: 2,
    room: 260,
    transfer: 440,
    tiers: [420, 680, 1260],
    lounge: 1025,
  },
  {
    name: "Tennis Finals Week",
    country: "Italy",
    city: "Turin",
    date: "Nov 15 to 22",
    days: 27,
    ticket: "Finals pass",
    nights: 7,
    room: 1120,
    transfer: 80,
    tiers: [420, 675, 1120],
    lounge: 775,
  },
  {
    name: "Season Finale Grand Prix",
    country: "United Arab Emirates",
    city: "Abu Dhabi",
    date: "Dec 4 to 6",
    days: 46,
    ticket: "3 day race pass",
    nights: 3,
    room: 1680,
    transfer: 320,
    tiers: [520, 1100, 2900],
    lounge: 1850,
  },
  {
    name: "City Marathon",
    country: "Spain",
    city: "Valencia",
    date: "Dec 6",
    days: 48,
    ticket: "Marathon registration",
    nights: 2,
    room: 440,
    transfer: 120,
    tiers: [220, 390, 720],
    lounge: 580,
  },
] as const;
export const tiers = ["Essential", "Premium", "VIP"] as const;
export const filters = [
  "All statuses",
  "At risk only",
  "Pending",
  "Confirmed",
  "Fulfilled",
  "Cancelled",
];
export const travelSteps = ["Event", "Package", "Traveler", "Review"] as const;
export type Booking = {
  trip: number;
  tier: number;
  travelers: number;
  rooms: number;
  name: string;
  email: string;
};
export type TravelOrder = Booking & {
  id: string;
  payment: "unpaid" | "deposit" | "paid";
  issued: number[];
  cancelled: boolean;
};
export const blankOrder: Booking = {
  trip: -1,
  tier: 1,
  travelers: 2,
  rooms: 1,
  name: "",
  email: "",
};
export function euro(value: number) {
  return "€" + value.toLocaleString("en-US", { maximumFractionDigits: 2 });
}
export function travelItems(booking: Booking) {
  const trip = trips[booking.trip];
  if (!trip || !tiers[booking.tier]) return [];
  const items: { label: string; units: number; price: number }[] = [
    { label: trip.ticket, units: booking.travelers, price: trip.tiers[booking.tier] },
    { label: "Hotel, " + trip.nights + " nights", units: booking.rooms, price: trip.room },
    { label: "Airport and venue transfers", units: 1, price: trip.transfer },
  ];
  if (booking.tier === 2)
    items.push({ label: "Hospitality lounge", units: booking.travelers, price: trip.lounge });
  return items;
}
export function bookingTotal(booking: Booking) {
  return travelItems(booking).reduce((sum, item) => sum + item.units * item.price, 0);
}
export function bookingIssue(booking: Booking, step: number) {
  if (!trips[booking.trip]) return "Select an event to continue.";
  if (step > 1) {
    if (!tiers[booking.tier]) return "Choose a package.";
    if (!Number.isInteger(booking.travelers) || booking.travelers < 1 || booking.travelers > 24)
      return "Choose 1 to 24 travelers.";
    if (
      !Number.isInteger(booking.rooms) ||
      booking.rooms > booking.travelers ||
      booking.rooms * 2 < booking.travelers
    )
      return "Each room sleeps one or two travelers.";
  }
  if (step > 2) {
    if (!booking.name.trim()) return "Enter the lead traveler's name.";
    const mail = checkAddresses(booking.email);
    if (
      mail.error ||
      mail.people.length !== 1 ||
      booking.email.trim().toLowerCase() !== mail.people[0].email
    )
      return "Enter one valid email address.";
  }
  return "";
}
export function orderDetails(order: TravelOrder) {
  const lines = travelItems(order);
  const total = bookingTotal(order),
    deposit = Math.round(total * 0.3);
  const issued = order.issued.length;
  const status = order.cancelled
    ? "Cancelled"
    : order.payment === "unpaid"
      ? "Pending"
      : issued === lines.length
        ? "Fulfilled"
        : "Confirmed";
  const paid = order.payment === "paid" ? total : order.payment === "deposit" ? deposit : 0;
  const atRisk = !order.cancelled && status !== "Fulfilled" && trips[order.trip].days <= 7;
  return {
    ...order,
    lines,
    issuedCount: issued,
    total,
    deposit,
    status,
    atRisk,
    paid,
    due: order.cancelled ? 0 : total - paid,
  };
}
export type OrderRow = ReturnType<typeof orderDetails>;
export type OrderChange = "deposit" | "cancel" | "fulfill" | { item: number };
export function updateOrder(order: TravelOrder, change: OrderChange): TravelOrder {
  if (order.cancelled) return order;
  if (change === "cancel")
    return order.issued.length === travelItems(order).length
      ? order
      : { ...order, cancelled: true };
  if (change === "deposit")
    return order.payment === "unpaid" ? { ...order, payment: "deposit" } : order;
  if (order.payment === "unpaid") return order;
  const lines = travelItems(order);
  if (change === "fulfill") return { ...order, issued: lines.map((_, index) => index) };
  if (!lines[change.item]) return order;
  return {
    ...order,
    issued: order.issued.includes(change.item)
      ? order.issued.filter((item) => item !== change.item)
      : [...order.issued, change.item],
  };
}
export function newOrder(orders: TravelOrder[], booking: Booking): TravelOrder | null {
  if (bookingIssue(booking, 4)) return null;
  const sequence = Math.max(4128, ...orders.map((row) => Number(row.id.slice(4)))) + 1;
  return {
    ...booking,
    id: "ORD-" + sequence,
    name: booking.name.trim(),
    email: booking.email.trim().toLowerCase(),
    payment: "unpaid",
    issued: [],
    cancelled: false,
  };
}
export function travelTotals(rows: OrderRow[]) {
  const current = rows.filter((row) => !row.cancelled);
  const sum = (get: (row: OrderRow) => number) => current.reduce((n, row) => n + get(row), 0);
  const items = sum((row) => row.lines.length),
    issued = sum((row) => row.issuedCount);
  return {
    orders: current.length,
    travelers: sum((row) => row.travelers),
    revenue: sum((row) => row.total),
    risk: sum((row) => Number(row.atRisk)),
    items,
    issued,
    readiness: items ? Math.round((100 * issued) / items) : 0,
  };
}
export function filterOrders(rows: OrderRow[], search: string, filter: string, event: number) {
  const q = search.trim().toLowerCase();
  return rows.filter(
    (row) =>
      (event < 0 || row.trip === event) &&
      (filter === filters[0] || (filter === filters[1] && row.atRisk) || filter === row.status) &&
      [row.name, row.id, trips[row.trip].name, trips[row.trip].city, trips[row.trip].country].some(
        (value) => value.toLowerCase().includes(q),
      ),
  );
}
