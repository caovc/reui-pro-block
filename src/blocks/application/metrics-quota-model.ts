export const services = [
  { name: "Search", calls: 1240 },
  { name: "Reports", calls: 650 },
  { name: "Sync", calls: 260 },
];
export const monthlyCalls = 5000;
export const unitRate = 0.002;

export function callValue(calls: number) {
  return "$" + (calls * unitRate).toFixed(2);
}

export function summarizeUsage(rows: readonly { calls: number }[], quota: number) {
  const used = rows.reduce((sum, row) => sum + row.calls, 0);
  const included = Math.min(used, quota);
  return {
    used,
    free: quota - included,
    value: callValue(used),
    credit: callValue(included),
    due: callValue(used - included),
  };
}
