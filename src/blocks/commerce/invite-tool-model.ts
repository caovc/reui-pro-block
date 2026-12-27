// Coordinates share a 624-unit plane with the SVG floor. A step across a
// grid diamond advances half a column and one row towards the camera.
export const services = [
  { name: "GitHub", use: "Review pull requests", column: 0, row: 0 },
  { name: "Supabase", use: "Read database schema", column: -3, row: 1 },
  { name: "OpenAI", use: "Draft release summaries", column: -6, row: 2 },
  { name: "Replit", use: "Explore project files", column: 4, row: 2 },
  { name: "Slack", use: "Preview team updates", column: 1, row: 3 },
  { name: "Redis", use: "Inspect cache metrics", column: -2, row: 4 },
  { name: "Docker", use: "List development images", column: -5, row: 5 },
  { name: "n8n", use: "Browse automation workflows", column: -8, row: 6 },
  { name: "Linear", use: "Review issues and projects", column: -1, row: 7 },
  { name: "Clerk", use: "List sample organizations", column: -4, row: 8 },
  { name: "Discord", use: "Browse community channels", column: -7, row: 9 },
] as const;

export type Integration = (typeof services)[number]["name"];
export function tilePosition({ column, row }: { column: number; row: number }) {
  return { x: 392 + (column * 130) / 3, y: 34 + row * 25 };
}
export function filterServices(query: string) {
  const term = query.trim().toLowerCase();
  return services.filter((service) =>
    (service.name + " " + service.use).toLowerCase().includes(term),
  );
}
export function toggleService(selected: readonly Integration[], name: Integration) {
  return selected.includes(name) ? selected.filter((entry) => entry !== name) : [...selected, name];
}
export function changesPending(active: readonly Integration[], draft: readonly Integration[]) {
  return active.length !== draft.length || active.some((name) => !draft.includes(name));
}
