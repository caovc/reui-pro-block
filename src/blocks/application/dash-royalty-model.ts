import {
  addDays,
  differenceInCalendarDays,
  eachDayOfInterval,
  format,
  isSameDay,
  isWithinInterval,
  setHours,
  startOfDay,
  subDays,
} from "date-fns";
import type { ReportRange } from "./dash-shared-range-model";

const demoNow = new Date(2026, 5, 25, 11, 30);
export const royaltyToday = startOfDay(demoNow);
export const royaltyWindow = { from: subDays(royaltyToday, 29), to: royaltyToday };
export const currency = (value: number) => "$" + value.toLocaleString("en-US");
export const lanes = [
  { name: "Project Card", note: "daily clear", next: "today", suffix: "1638", balance: 271840 },
  {
    name: "Reserve Account",
    note: "Friday sweep",
    next: "Friday",
    suffix: "5924",
    balance: 159260,
  },
  { name: "Partner Wallet", note: "artist split", next: "queued", suffix: "6109", balance: 76430 },
];
export const channelLabels = {
  "Direct Sales": "Direct",
  Licensing: "License",
  Streaming: "Stream",
  "Live Tips": "Tips",
};
export const channels = ["All Channels", ...Object.keys(channelLabels)];
type Channel = keyof typeof channelLabels;
type State = "Pending" | "Cleared" | "In Review" | "Flagged";

function movement(
  id: number,
  daysAgo: number,
  time: string,
  source: string,
  artist: string,
  channel: Channel,
  amount: number,
  fee: number,
  status: State,
) {
  const date = addDays(royaltyToday, -daysAgo);
  const [hours, minutes] = time.split(":").map(Number);
  date.setHours(hours, minutes);
  return { id: "ROY-" + id, date, source, artist, channel, amount, fee, status };
}

export const movements = [
  movement(
    5128,
    0,
    "10:40",
    "Paper Grain Set",
    "Pine Print",
    "Direct Sales",
    28740,
    670,
    "Pending",
  ),
  movement(
    5127,
    0,
    "08:20",
    "Monthly Audio Pool",
    "Common Field",
    "Streaming",
    33920,
    890,
    "Cleared",
  ),
  movement(
    5126,
    1,
    "15:30",
    "Midnight Typeface",
    "Pine Print",
    "Direct Sales",
    81140,
    1670,
    "Cleared",
  ),
  movement(5125, 2, "11:10", "Studio Sync Fee", "Clay Cinema", "Licensing", 61200, 2060, "Pending"),
  movement(5124, 3, "12:40", "Loop Collection", "Common Field", "Streaming", 36280, 910, "Cleared"),
  movement(5123, 4, "21:10", "Benefit Set Tips", "Vera Lane", "Live Tips", 19460, 420, "In Review"),
  movement(5122, 6, "06:15", "Cover License", "Quarry Press", "Licensing", 48120, 1590, "Flagged"),
  movement(
    5121,
    7,
    "14:20",
    "Ink Brush Bundle",
    "Pine Print",
    "Direct Sales",
    43620,
    1250,
    "Cleared",
  ),
  movement(5120, 10, "10:10", "May Stream Share", "Vera Lane", "Streaming", 29700, 620, "Cleared"),
  movement(
    5119,
    12,
    "20:30",
    "Festival Replay",
    "Common Field",
    "Live Tips",
    15680,
    290,
    "Cleared",
  ),
  movement(5118, 14, "13:15", "Brand Edition", "Pine Print", "Licensing", 58300, 1480, "Cleared"),
  movement(
    5117,
    17,
    "11:00",
    "Cabin Textures",
    "Quarry Press",
    "Direct Sales",
    32700,
    770,
    "Cleared",
  ),
  movement(
    5116,
    19,
    "08:15",
    "Catalog Royalties",
    "Vera Lane",
    "Streaming",
    44830,
    1040,
    "Cleared",
  ),
  movement(5115, 23, "22:30", "Late Show Tips", "Clay Cinema", "Live Tips", 18300, 330, "Cleared"),
  movement(5114, 26, "09:40", "Trailer Rights", "Vera Lane", "Licensing", 51860, 1280, "Cleared"),
  movement(
    5113,
    29,
    "10:20",
    "Stencil Collection",
    "Pine Print",
    "Direct Sales",
    19650,
    480,
    "Cleared",
  ),
];
export type Movement = (typeof movements)[number];

export const bufferLimit = 225000;
export function royaltySummary() {
  const live = lanes.reduce((sum, lane) => sum + lane.balance, 0);
  const held = movements.filter((row) => row.status === "Pending" || row.status === "In Review");
  const buffer = held.reduce((sum, row) => sum + row.amount, 0);
  const burden = held.reduce((sum, row) => sum + row.fee, buffer);
  const settling = movements
    .filter((row) => row.status === "Flagged")
    .reduce((sum, row) => sum + row.amount - row.fee, 0);
  return {
    live,
    buffer,
    burden,
    settling,
    percent: Math.min(100, Math.round((100 * burden) / bufferLimit)),
  };
}

export function filterRoyalties(range: ReportRange, query = "", channel = "All Channels") {
  const term = query.trim().toLowerCase();
  return movements.filter(
    (row) =>
      isWithinInterval(startOfDay(row.date), {
        start: startOfDay(range.from),
        end: startOfDay(range.to),
      }) &&
      (channel === "All Channels" || channel === row.channel) &&
      [row.id, row.artist, row.status, row.source, row.channel, channelLabels[row.channel]].some(
        (text) => text.toLowerCase().includes(term),
      ),
  );
}

// Synthetic pace and actual demo ledger have different granularity. The chart
// includes small receipts. Only large movements are itemized in the grid.
export function royaltyPace(range: ReportRange) {
  const hourly = isSameDay(range.from, range.to);
  const slots = hourly
    ? Array.from(
        { length: isSameDay(range.to, demoNow) ? demoNow.getHours() + 1 : 24 },
        (_, hour) => setHours(startOfDay(range.from), hour),
      )
    : eachDayOfInterval({ start: range.from, end: range.to });
  return slots.map((point) => {
    const day = differenceInCalendarDays(point, royaltyToday);
    const i = hourly ? day * 24 + point.getHours() : day;
    const name = format(point, hourly ? "ha" : "MMM d");
    const volume =
      89000 + Math.sin(i * 0.73) * 8600 + Math.cos(i * 1.3) * 4200 - (i % 7 === -3 ? 12200 : 0);
    const receipts = Math.round(volume * (hourly ? 0.045 : 1));
    return { name, receipts, buffer: Math.round(receipts * (0.18 + 0.015 * Math.cos(i * 0.6))) };
  });
}
