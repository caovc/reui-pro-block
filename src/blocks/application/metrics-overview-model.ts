export type MetricRule = {
  direction: "At least" | "At most";
  threshold: number;
};

export function matchesRule(value: number, rule?: MetricRule) {
  if (!rule || !Number.isFinite(value) || !Number.isFinite(rule.threshold)) return false;
  return rule.direction === "At least" ? value >= rule.threshold : value <= rule.threshold;
}

export type MetricPreferences = {
  name: string;
  showTrend?: boolean;
  pinned?: boolean;
  removed?: boolean;
  rule?: MetricRule;
};

export type MetricTileData = {
  name: string;
  value: number;
  previous: number;
  format?: "millions" | "dollars" | "percent";
  // Source period changes are independent of rounded display values.
  delta: number;
  positive?: boolean;
  background?: string;
};

export function displayMetric(value: number, format?: MetricTileData["format"]) {
  switch (format) {
    case "millions":
      return (value / 1_000_000).toFixed(1) + "M";
    case "dollars":
      return "$" + (value / 1_000_000).toFixed(1) + "M";
    case "percent":
      return value.toFixed(1) + "%";
    default:
      return value.toLocaleString("en-US");
  }
}

export function orderMetrics(items: MetricTileData[], settings: Record<string, MetricPreferences>) {
  // Sort the copy so unpinning restores the original order. Preferences are
  // keyed by the immutable source name, even if the display name changes.
  const visible = items.filter((item) => !settings[item.name]?.removed);
  const hidden = items.filter((item) => settings[item.name]?.removed);
  visible.sort((a, b) => Number(!!settings[b.name]?.pinned) - Number(!!settings[a.name]?.pinned));
  return { visible, hidden };
}
