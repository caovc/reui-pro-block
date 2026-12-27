export const usagePeriods = [28, 60, 90, 76, 70, 55, 62];

export function usageGeometry(values: number[]) {
  const peak = Math.max(...values);
  return values.map((value, index) => {
    const extrusion = Math.round(2 * value);
    return {
      value,
      peak: value === peak,
      left: 0.5 + index * 14.25,
      bottom: 3 + index * 10,
      height: (extrusion + 46) / 5,
      extrusion,
    };
  });
}

export function consoleTilt(x: number, y: number, width: number, height: number) {
  const center = (value: number, size: number) =>
    size > 0 ? Math.max(-1, Math.min(1, (2 * value) / size - 1)) : 0;
  return { x: -center(y, height) * 4 || 0, y: center(x, width) * 5 };
}

export function changeConnection(selected: string[], name: string) {
  return selected.includes(name)
    ? selected.filter((current) => name !== current)
    : [...selected, name];
}
