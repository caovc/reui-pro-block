import { addDays, format, isWithinInterval } from "date-fns";
import type { ReportRange } from "./dash-shared-range-model";

export const retailWindow: ReportRange = { from: new Date(2025, 7, 1), to: new Date(2025, 7, 4) };
export const retailFirstDay = new Date(2024, 0, 1);
export const retailMoney = (amount: number) => "$" + amount.toLocaleString("en-US");

const products = [
  ["Ridge Travel Case", "RDG-32", 168],
  ["Field Satchel", "FLD-17", 324],
  ["Fold Reading Lamp", "FOLD-BR", 126],
  ["Basin Dock", "BSN-CH", 109],
  ["Studio Stand", "STD-OAK", 179],
] as const;
const stages = {
  Paid: "Shipped",
  Pending: "Packing",
  Review: "On Hold",
  Refunded: "Returned",
} as const;
type Payment = keyof typeof stages;
function order(
  id: number,
  offset: number,
  customer: string,
  channel: string,
  index: number,
  qty: number,
  status: Payment,
  progress: number,
) {
  const [product, sku, price] = products[index];
  return {
    id: "BLO-" + id,
    date: addDays(retailWindow.to, offset),
    customer,
    channel,
    product,
    sku,
    qty,
    amount: price * qty,
    status,
    progress,
    fulfillment: stages[status],
  };
}
export const orders = [
  order(8725, 0, "Robin Wade", "Direct", 0, 3, "Paid", 100),
  order(8712, 0, "Dominic Ray", "Partner", 2, 2, "Pending", 58),
  order(8689, -1, "Nika Shah", "Marketplace", 1, 1, "Review", 29),
  order(8651, -2, "Adrian Ford", "Retail", 3, 2, "Refunded", 100),
  order(8635, -2, "Lara Clark", "Partner", 0, 4, "Paid", 86),
  order(8620, -3, "Ivy Lee", "Direct", 4, 1, "Paid", 100),
  order(8603, -4, "Florence Roy", "Marketplace", 4, 3, "Pending", 68),
  order(8591, -6, "Noah Hall", "Direct", 1, 2, "Paid", 89),
  order(8532, -12, "Kara Holt", "Partner", 3, 4, "Paid", 100),
  order(8406, -21, "Evan Wu", "Retail", 2, 1, "Review", 21),
  order(8302, -32, "Esther Lane", "Direct", 4, 3, "Paid", 92),
  order(8034, -91, "Mateo Day", "Partner", 2, 5, "Refunded", 100),
  order(7425, -230, "Keira Park", "Retail", 1, 2, "Paid", 100),
];
export type RetailOrder = (typeof orders)[number];

export function ordersFor(range: ReportRange, search: string, exceptions: boolean) {
  const term = search.trim().toLowerCase();
  return orders.filter(
    (row) =>
      isWithinInterval(row.date, { start: range.from, end: range.to }) &&
      (!exceptions || row.status !== "Paid") &&
      [row.id, row.customer, row.channel, row.product, row.sku, row.fulfillment, row.status].some(
        (text) => text.toLowerCase().includes(term),
      ),
  );
}

function totals(name: string, online: number, store: number, plan: number) {
  return { name, online, store, plan, revenue: online + store };
}
export const days = [
  totals("Aug 01", 16120, 11900, 29200),
  totals("Aug 02", 19200, 13300, 30200),
  totals("Aug 03", 15540, 14550, 27900),
  totals("Aug 04", 20540, 18700, 31800),
];
const lastMonth = [
  totals("Jul 01", 120500, 82400, 190000),
  totals("Jul 08", 108250, 96400, 210000),
  totals("Jul 15", 130550, 99750, 212000),
  totals("Jul 22", 122950, 93900, 198000),
  totals("Jul 29", 54100, 42600, 105000),
];
const month = days.reduce(
  (a, d) => totals("Aug 01", a.online + d.online, a.store + d.store, a.plan + d.plan),
  totals("Aug 01", 0, 0, 0),
);
export function revenuePace(quarter: boolean) {
  const points = quarter ? [...lastMonth, month] : days;
  const booked = points.reduce((sum, d) => sum + d.revenue, 0);
  const plan = points.reduce((sum, d) => sum + d.plan, 0);
  const margin = quarter ? 0.34 : 0.32;
  return { points, booked, plan, gap: booked - plan, profit: Math.round(booked * margin), margin };
}

export const orderShare = [
  [16, 8, 11],
  [18, 10, 12],
  [21, 9, 13],
  [19, 12, 17],
].map(([direct, partner, market], index) => {
  const total = direct + partner + market;
  return {
    name: format(addDays(retailWindow.from, index), "EEE"),
    total,
    direct: (100 * direct) / total,
    partner: (100 * partner) / total,
    market: (100 * market) / total,
  };
});
