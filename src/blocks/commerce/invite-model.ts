// A fixed calendar keeps the local sales demo stable across client dates.
// Use civil dates throughout. Slots are labeled in UTC and never dispatched.
export const firstCallDay = new Date(2027, 2, 8);
export const lastCallDay = new Date(2027, 3, 12);

export type DemoCall = { day: Date; time: string };

function dateKey(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

export function callSlots(date: Date): readonly string[] {
  const day = dateKey(date);
  if (!Number.isFinite(day) || day < dateKey(firstCallDay) || day > dateKey(lastCallDay)) return [];
  switch (date.getDay()) {
    case 1:
    case 3:
      return ["09:00", "13:00", "16:00"];
    case 2:
    case 4:
      return ["10:00", "14:00", "17:00"];
    case 5:
      return ["09:00", "11:00"];
    default:
      return [];
  }
}

export function validCall({ day, time }: DemoCall) {
  return callSlots(day).includes(time);
}

export function monthOpening(month: Date) {
  for (let day = 1; day <= 31; day++) {
    const next = new Date(month.getFullYear(), month.getMonth(), day);
    if (next.getMonth() !== month.getMonth()) break;
    if (callSlots(next).length) return next;
  }
  return null;
}
