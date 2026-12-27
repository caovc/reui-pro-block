const percentage = new Intl.NumberFormat("en-US", {
  style: "percent",
  signDisplay: "exceptZero",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function relativeChange(value: number, previous: number) {
  // A zero baseline has no meaningful percentage change.
  if (previous === 0) return value === 0 ? percentage.format(0) : "New";
  return percentage.format((value - previous) / Math.abs(previous));
}
