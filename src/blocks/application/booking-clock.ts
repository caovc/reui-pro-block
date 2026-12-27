import {
  DEFAULT_TIME_PICKER_I18N,
  formatTimeValue,
  parseTimeValue,
} from "@/components/reui/time-picker";

// The free ReUI TimePicker owns time parsing and formatting. The block adds
// only duration arithmetic and the Pro preview's flat HH:mm Select view.
export const timeValue = (minutes: number) =>
  formatTimeValue({
    hour: Math.floor(minutes / 60),
    minute: minutes % 60,
    second: 0,
  });
export const time12 = (value: string, capital = true, leadingZero = true) => {
  const time = parseTimeValue(value);
  if (!time) return "";
  return DEFAULT_TIME_PICKER_I18N.functions.formatValue(time, {
    hourCycle: 12,
    granularity: "minute",
    periodPosition: "end",
    labels: {
      ...DEFAULT_TIME_PICKER_I18N.labels,
      am: capital ? "AM" : "am",
      pm: capital ? "PM" : "pm",
    },
    formatSegment: (part, unit) =>
      unit === "hour" && !leadingZero
        ? String(part)
        : DEFAULT_TIME_PICKER_I18N.functions.formatSegment(part, unit),
  });
};
