// Local, independent samples. Colors and stable IDs are distinct so renamed
// calendars keep their events, visibility and front-desk counts.
import { dayMs, monthDate } from "./agenda-model.ts";
import { colors, type Meeting, type Stream } from "./agenda-personal-model.ts";

export const contacts = [
  "Mira Park",
  "Jules Vega",
  "Robin Hart",
  "Faye Chen",
  "Sami Woods",
  "Ezra Pike",
];
export const guests = [
  "Avery Webb",
  "Jaya Das",
  "Ravi Bose",
  "Mo Chen",
  "Sara Flynn",
  "Alex Wu",
  "Mira Voss",
  "Teo Diaz",
  "Sam Cole",
];

export function seedStreams(hotel: boolean): Stream[] {
  const data = hotel
    ? [
        ["arrivals", "Arrivals", colors.Blue],
        ["departures", "Departures", colors.Amber],
        ["housekeeping", "Housekeeping", colors.Teal],
        ["functions", "Functions", colors.Violet],
        ["services", "Guest Services", colors.Rose],
      ]
    : [
        ["work", "Work", colors.Blue],
        ["meetings", "Meetings", colors.Violet],
        ["focus", "Focus", colors.Amber],
        ["personal", "Personal", colors.Emerald],
        ["travel", "Travel", colors.Rose],
      ];
  return data.map(([id, title, color]) => ({ id, title, color, visible: true }));
}
function timed(
  id: string,
  resourceId: string,
  title: string,
  day: number,
  hour: number,
  minutes: number,
  people: string[] = [],
  place = "",
): Meeting {
  const start = monthDate(7, day, Math.floor(hour), Math.round((hour % 1) * 60));
  return {
    id,
    resourceId,
    title,
    start,
    end: new Date(start.getTime() + minutes * 60_000),
    data: { people, place, notes: "" },
  };
}
function banner(
  id: string,
  resourceId: string,
  title: string,
  day: number,
  length: number,
  readOnly = false,
): Meeting {
  return {
    ...timed(id, resourceId, title, day, 0, (length * dayMs) / 60000),
    allDay: true,
    readOnly,
  };
}

export function officeMeetings(mini: boolean): Meeting[] {
  const [mira, jules, robin, faye] = contacts;
  return [
    banner("leave", "personal", "Time off", 1, 3, true),
    timed("catch-up", "meetings", "1:1 with Mira", mini ? 7 : 2, 11, 30, [mira], "Garden room"),
    {
      ...timed(
        "planning",
        "meetings",
        "Weekly planning",
        6,
        9.5,
        30,
        [mira, jules],
        "Meeting room 2",
      ),
      recurrence: { freq: "weekly", count: 3 },
    },
    timed(
      "review",
      "work",
      "Design review",
      mini ? 6 : 7,
      mini ? 14 : 10,
      60,
      [jules, robin],
      "Studio",
    ),
    banner("retreat", "travel", "Offsite", mini ? 10 : 9, mini ? 1 : 2),
    timed(
      "roadmap",
      "meetings",
      "Roadmap review",
      mini ? 9 : 14,
      13,
      90,
      [mira, jules, faye],
      "Loft",
    ),
    timed("focus", "focus", "Focus block", mini ? 7 : 15, 14, 120),
    timed("client", "meetings", "Client call with Linden", mini ? 9 : 17, mini ? 13.5 : 15, 30, [
      faye,
    ]),
    timed("interview", "meetings", "Systems interview", mini ? 9 : 21, 10, 45),
    timed("quarter", "work", "Quarterly planning", 23, 13, 90, [mira, jules, faye]),
    timed("month", "meetings", "Monthly review", 28, 10, 60, [mira, jules, robin, faye]),
    banner("release", "work", "Release day", 30, 1),
    ...(mini
      ? [timed("lunch", "personal", "Lunch with Jules", 8, 12.5, 60, [jules], "Terrace")]
      : []),
  ];
}

export function hotelBookings(): Meeting[] {
  const bookings: Meeting[] = [
    banner("summit", "functions", "Alder conference", 6, 4),
    banner("wedding", "functions", "Lake wedding", 10, 2),
    { ...timed("hall", "functions", "Ballroom refit", 7, 8, 540, [], "Ballroom"), readOnly: true },
    timed("rehearsal", "functions", "Wedding rehearsal", 9, 13, 90, [], "Patio"),
    timed("spa", "services", "Spa appointment", 9, 13.5, 30, [guests[4]], "Spa"),
    timed("coach", "services", "Group coach", 11, 14, 60, [], "Lobby"),
    timed("airport", "services", "Airport transfer", 12, 9.25, 45, [guests[8]], "Lobby"),
    timed("clean", "housekeeping", "Deep clean, floor 9", 8, 9, 240, [], "Floor 9"),
    {
      ...timed(
        "turn",
        "housekeeping",
        "Turndown round",
        6,
        18,
        90,
        [],
        "14 suites and VIP arrivals",
      ),
      recurrence: { freq: "daily", count: 7 },
    },
  ];
  const depths = [8, 8.5, 7.25, 8, 7.5, 8.75, 8.25];
  for (let i = 0; i < 7; i++) {
    const day = i + 6;
    const stay = (
      arriving: boolean,
      guest: number,
      hour: number,
      room: string,
      minutes: number,
    ) => {
      const person = guests[guest];
      const event = timed(
        (arriving ? "in-" : "out-") + day + "-" + guest,
        arriving ? "arrivals" : "departures",
        (arriving ? "Check in " : "Check out ") + person.split(" ")[1],
        day,
        hour,
        minutes,
        [person],
        room,
      );
      event.data.stay = {
        status: arriving ? "Expected" : day === 8 && guest === 3 ? "Due Out" : "Checked out",
        plan: guest % 2 ? "Standard" : "Flexible",
        rate: 165 + guest * 18,
        nights: (guest % 3) + 1,
      };
      bookings.push(event);
    };
    stay(false, i, depths[i], i === 2 ? "Room 418" : "Room " + (301 + i * 13), 30);
    if (i !== 6)
      stay(
        false,
        i + 1,
        [9.25, 10, 9.75, 11.25, 9, 10.5][i],
        i === 2 ? "Room 825" : "Room " + (508 + i * 19),
        30,
      );
    bookings.push(
      timed(
        "turnover-" + day,
        "housekeeping",
        "Turnover round",
        day,
        [10.5, 11, 10.25, 12, 10, 11.5, 9.5][i],
        60,
        [],
        "Departure rooms",
      ),
    );
    stay(
      true,
      (i + 3) % guests.length,
      [14.5, 15, 14, 15.5, 14.25, 15.75, 13.75][i],
      i === 2 ? "Courtyard Suite 1204" : "Room " + (205 + i * 11),
      45,
    );
    stay(
      true,
      (i + 5) % guests.length,
      [16.25, 17.5, 16.75, 17, 16.5, 17.25, 16][i],
      i === 2 ? "Junior Suite 1003" : "Room " + (607 + i * 12),
      30,
    );
  }
  return bookings;
}
