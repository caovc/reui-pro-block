import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";

export const today = "2026-10-21";
export const dateOf = (iso: string) => parseISO(iso);
export const isoDay = (d: Date) => format(d, "yyyy-MM-dd");
export const shift = (iso: string, n: number) => isoDay(addDays(dateOf(iso), n));
export const dayText = (iso: string, pattern = "EEE d MMM") => format(dateOf(iso), pattern);
export const euros = (n: number) => "€" + Math.round(n).toLocaleString("en-US");
export const nightsText = (n: number) => n + (n === 1 ? " night" : " nights");

export const channels = ["Direct", "Agency", "Corporate", "Walk-in"];
export const plans = ["Flexible", "Corporate", "Advance purchase", "Agency standard"];
export type Room = {
  id: string;
  floor: string;
  type: string;
  beds: string;
  sleeps: number;
  rack: number;
};
function room(id: number, type: string, beds: string, sleeps: number, rack: number): Room {
  return { id: String(id), floor: "Floor " + Math.floor(id / 100), type, beds, sleeps, rack };
}
export const rooms = [
  room(201, "Deluxe King", "1 king", 2, 210),
  room(202, "Deluxe Twin", "2 twins", 2, 195),
  room(203, "Courtyard Double", "1 double", 2, 165),
  room(204, "Accessible King", "1 king", 2, 210),
  room(205, "Courtyard Double", "1 double", 3, 175),
  room(301, "Deluxe King", "1 king", 2, 225),
  room(302, "Deluxe Twin", "2 twins", 2, 205),
  room(303, "Deluxe King", "1 king", 2, 225),
  room(304, "Courtyard Double", "1 double", 2, 170),
  room(305, "River Suite", "1 king, 1 sofa", 4, 395),
  room(401, "River Suite", "1 king, 1 sofa", 4, 410),
  room(402, "Deluxe King", "1 king", 2, 235),
  room(403, "Deluxe Twin", "2 twins", 2, 215),
  room(404, "Terrace Suite", "1 king", 4, 620),
];
export const floors = [...new Set(rooms.map((r) => r.floor))];
export const findRoom = (id: string) => rooms.find((r) => r.id === id);
export function planPrice(id: string, plan: string) {
  const rack = findRoom(id)?.rack ?? 0;
  return Math.round(
    rack *
      (plan === "Advance purchase"
        ? 0.85
        : plan === "Corporate"
          ? 0.9
          : plan === "Agency standard"
            ? 1.06
            : 1),
  );
}

export const statuses = [
  "Confirmed",
  "Checked in",
  "Checked out",
  "No show",
  "Maintenance block",
  "Cancelled",
] as const;
export type Status = (typeof statuses)[number];
export type Stay = {
  id: string;
  room: string;
  name: string;
  country: string;
  email: string;
  parking: number;
  start: string;
  end: string;
  status: Status;
  adults: number;
  children: number;
  channel: string;
  plan: string;
  price: number;
  paid: number;
  note: string;
  vip: boolean;
  late: boolean;
  activity: string[];
};
export const nights = (stay: Pick<Stay, "end" | "start">) =>
  differenceInCalendarDays(dateOf(stay.end), dateOf(stay.start));
export const bill = (stay: Stay) => nights(stay) * stay.price + stay.parking;
export const balance = (stay: Stay) => bill(stay) - stay.paid;
export function blankStay(id: string, start: string, room = "", days = 1, block = false): Stay {
  return {
    id,
    room,
    start,
    end: shift(start, days),
    name: "",
    country: "United Kingdom",
    email: "",
    parking: 0,
    status: block ? "Maintenance block" : "Confirmed",
    adults: block ? 0 : 1,
    children: 0,
    channel: block ? "Maintenance" : "Direct",
    plan: "Flexible",
    price: block ? 0 : planPrice(room, "Flexible"),
    paid: 0,
    note: "",
    vip: false,
    late: false,
    activity: [],
  };
}

// Fictional guests and negotiated rates. The board, folio and reports all
// consume these rows so a change appears on every surface at once.
export function initialStays() {
  const rows: Stay[] = [];
  const add = (
    number: number,
    offset: number,
    length: number,
    name: string,
    status: Status,
    rate?: number,
    country = "United States",
    vip = false,
    parking = 0,
  ) => {
    const i = rows.length;
    const block = status === "Maintenance block";
    const stay = blankStay(
      "BL-26-" + (4101 + i),
      shift(today, offset),
      String(number),
      length,
      block,
    );
    const channel = block ? "Maintenance" : channels[(i + 1) % channels.length];
    const plan =
      channel === "Agency" ? "Agency standard" : channel === "Corporate" ? "Corporate" : "Flexible";
    const price = rate ?? (block ? 0 : planPrice(stay.room, plan));
    const paid = offset > 0 ? 0 : price * length + parking;
    const activity = block
      ? ["Maintenance scheduled"]
      : [
          "Reservation created",
          ...(paid ? ["Paid"] : []),
          ...(status === "Confirmed" ? [] : [status]),
        ];
    rows.push({
      ...stay,
      name,
      email: block ? "" : "visitor" + (i + 1) + "@example.test",
      parking,
      status,
      country,
      channel,
      plan,
      price,
      paid,
      vip,
      adults: block ? 0 : (i % 2) + 1,
      late: offset + length === 0 && (number === 201 || number === 403),
      activity,
      note: vip ? "Late arrival. Keep a key at reception." : "",
    });
  };

  add(304, 0, 3, "Rae Lind", "Confirmed", 169, "Sweden", true, 36);
  add(401, 0, 2, "Leon Watts", "Confirmed", 381, "Canada", true);
  add(201, 0, 5, "Tara Cole", "Confirmed", 173, "Ireland");
  add(202, 0, 1, "Alex Wen", "Confirmed", 241, "Singapore");
  add(205, 0, 3, "Sam Elliott", "Confirmed", 174, "United Kingdom");
  add(301, 0, 3, "Rumi Ito", "Confirmed", 216, "Japan");
  add(305, 0, 2, "Zara Bell", "Confirmed", 404, "France");
  add(403, 0, 3, "Chris Ahn", "Confirmed", 195, "South Korea");
  add(404, 0, 3, "Ben Rivers", "Confirmed", 641, "Australia");
  add(204, -3, 5, "Mira Caldwell", "Checked in", 211);
  add(402, -2, 3, "Nia Hale", "Checked in", 210, "Canada");
  add(201, -5, 5, "Ami Park", "Checked in", 185, "South Korea");
  add(203, -3, 3, "Lina Day", "Checked in", 168, "India");
  add(301, -5, 5, "Luca Rossi", "Checked in", 225, "Italy");
  add(303, -2, 2, "Noel Clark", "Checked in", 225, "Portugal", true, 59);
  add(401, -3, 3, "Jo Arias", "Checked in", 420, "Mexico");
  add(403, -5, 5, "Theo Burke", "Checked in", 222, "Ireland");
  add(302, -1, 6, "Eli Cruz", "No show", 96, "Spain");
  add(202, -4, 2, "Rio Wright", "Checked out");
  add(205, -5, 3, "Sky McLean", "Checked out");
  add(302, -3, 2, "Erin Ray", "Checked out");
  add(303, -8, 6, "Viv Hall", "Checked out");
  add(304, -8, 6, "Casey Young", "Checked out");
  add(305, -7, 6, "Eden Lee", "Checked out");
  add(404, -9, 6, "Morgan Vale", "Checked out");
  add(202, 1, 3, "Ola Fox", "Confirmed", 244);
  add(402, 3, 2, "Window replacement", "Maintenance block");
  add(401, 2, 3, "Len Bell", "Confirmed");
  add(305, 2, 6, "Ren Frost", "Confirmed");
  add(204, 3, 6, "Chris Pike", "Confirmed");
  add(201, 5, 2, "Housekeeping", "Maintenance block");
  add(404, 3, 1, "Marcel Ford", "Confirmed");
  add(203, 3, 4, "Kai Zane", "Confirmed");
  add(205, 3, 5, "Indigo Rees", "Confirmed");
  return rows;
}

// A guaranteed no-show stays on the board and holds the room for the
// contracted nights until the desk releases or restores the booking.
export const occupies = (s: Stay) => s.status !== "Cancelled";
export const covers = (s: Stay, day: string) => s.start <= day && day < s.end;
export function conflict(rows: Stay[], s: Pick<Stay, "id" | "room" | "start" | "end">) {
  return rows.find(
    (v) => v.id !== s.id && v.room === s.room && occupies(v) && s.start < v.end && v.start < s.end,
  );
}
export function stayIssue(rows: Stay[], s: Stay) {
  const target = findRoom(s.room);
  if (!target) return "Pick a room.";
  if (!Number.isInteger(nights(s)) || nights(s) < 1 || nights(s) > 90)
    return "Choose a stay of 1 to 90 nights.";
  const block = s.status === "Maintenance block";
  if (!s.name.trim())
    return block ? "Enter a maintenance reason." : "Choose a profile or enter the guest name.";
  if (!block) {
    if (s.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.email))
      return "Enter a valid example email.";
    if (
      !Number.isInteger(s.adults) ||
      !Number.isInteger(s.children) ||
      s.adults < 1 ||
      s.children < 0 ||
      s.adults + s.children > target.sleeps
    )
      return "This room sleeps " + target.sleeps + " guests.";
    if (!Number.isInteger(s.price) || s.price <= 0 || s.price > 9999)
      return "Enter a nightly rate from €1 to €9,999.";
  }
  const other = occupies(s) && conflict(rows, s);
  return other ? "Room " + s.room + " is unavailable for these nights." : "";
}
export function saveStay(rows: Stay[], s: Stay, activity: string) {
  const next = {
    ...s,
    name: s.name.trim(),
    note: s.note.trim(),
    activity: [...s.activity, activity],
  };
  const error = stayIssue(rows, next);
  if (error) return { error, rows };
  return {
    error: "",
    rows: rows.some((r) => r.id === s.id)
      ? rows.map((r) => (r.id === s.id ? next : r))
      : [...rows, next],
  };
}
export function movedStay(s: Stay, room: string, start: Date, end: Date) {
  return { ...s, room, start: isoDay(start), end: isoDay(end) };
}
export const worklists = ["Arrivals", "Stayovers", "Departures"] as const;
export type Worklist = (typeof worklists)[number];
export function figures(stays: Stay[], day: string) {
  const real = stays.filter((s) => occupies(s) && s.status !== "Maintenance block");
  const sold = real.filter((s) => covers(s, day));
  const blocked = stays.filter((s) => s.status === "Maintenance block" && covers(s, day));
  const revenue = sold.reduce((n, s) => n + s.price, 0);
  const inventory = rooms.length - blocked.length;
  const groups = {
    Arrivals: real.filter((s) => s.start === day),
    Stayovers: real.filter((s) => s.status !== "No show" && s.start < day && day < s.end),
    Departures: real.filter((s) => s.status !== "No show" && s.end === day),
  };
  return {
    groups,
    inventory,
    sold,
    revenue,
    blocked,
    vacant: inventory - sold.length,
    occupancy: inventory ? (100 * sold.length) / inventory : 0,
    adr: sold.length ? revenue / sold.length : 0,
    revpar: inventory ? revenue / inventory : 0,
    arrivals: groups.Arrivals.length,
    departures: groups.Departures.length,
    pending: groups.Arrivals.filter((s) => s.status === "Confirmed").length,
    checkedIn: groups.Arrivals.filter(
      (s) => s.status === "Checked in" || s.status === "Checked out",
    ).length,
    checkedOut: groups.Departures.filter((s) => s.status === "Checked out").length,
    due: groups.Departures.filter((s) => s.status === "Checked in").length,
    late: groups.Departures.filter((s) => s.late).length,
  };
}

export function roomStatus(stays: Stay[], room: string, day: string) {
  const rows = stays.filter((s) => s.room === room && s.status !== "Cancelled");
  const occupied = rows.find((s) => occupies(s) && covers(s, day));
  const depart = rows.find((s) => s.end === day && s.status === "Checked in");
  if (occupied?.status === "Maintenance block") return "Blocked";
  if (occupied?.status === "Checked in") return "Occupied";
  if (occupied?.status === "No show") return "No show";
  if (depart) return occupied ? "Turnover" : "Due out";
  if (occupied) return "Arriving";
  return "Vacant";
}
export type Action =
  | "Check In"
  | "Check Out"
  | "No Show"
  | "Cancel Stay"
  | "Restore Stay"
  | "Release Room"
  | "Settle folio";
export function changeStatus(stays: Stay[], s: Stay, action: Action, day: string, signed = false) {
  const invalid = { error: "This stay cannot be changed on the selected day.", rows: stays };
  if (!stays.includes(s)) return invalid;
  switch (action) {
    case "Check In":
      if (s.status !== "Confirmed" || day !== s.start) return invalid;
      if (stays.some((r) => r.room === s.room && r.status === "Checked in" && r.end === day))
        return { error: "Check out the departing guest first.", rows: stays };
      if (!signed) return { error: "Add a test mark before checking in.", rows: stays };
      return saveStay(stays, { ...s, status: "Checked in" }, action);
    case "Check Out": {
      if (s.status !== "Checked in" || day <= s.start || day > s.end) return invalid;
      const charge = bill({ ...s, end: day });
      if (s.paid < charge) return { error: "Settle the folio before check-out.", rows: stays };
      const activity =
        s.paid > charge
          ? [...s.activity, "Credit adjusted by " + euros(s.paid - charge)]
          : s.activity;
      return saveStay(
        stays,
        { ...s, end: day, status: "Checked out", paid: charge, activity },
        action,
      );
    }
    case "Settle folio":
      if (!["Confirmed", "Checked in"].includes(s.status) || !balance(s)) return invalid;
      return saveStay(
        stays,
        { ...s, paid: bill(s) },
        balance(s) > 0 ? "Paid " + euros(balance(s)) : "Credit adjusted by " + euros(-balance(s)),
      );
    case "No Show":
      return s.status === "Confirmed" && s.start === day
        ? saveStay(stays, { ...s, status: "No show" }, action)
        : invalid;
    case "Cancel Stay":
      return s.status === "Confirmed" || s.status === "No show"
        ? saveStay(stays, { ...s, status: "Cancelled" }, action)
        : invalid;
    case "Restore Stay":
      return s.status === "Cancelled" || s.status === "No show"
        ? saveStay(stays, { ...s, status: "Confirmed" }, action)
        : invalid;
    case "Release Room":
      return s.status === "Maintenance block"
        ? { error: "", rows: stays.filter((row) => s.id !== row.id) }
        : invalid;
  }
}
