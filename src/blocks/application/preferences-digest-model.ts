export type Channel = "Email" | "Slack" | "In-app" | "In App";
export type AlertType = {
  name: string;
  detail?: string;
  delivery: readonly Channel[];
};
export type AlertGroup = { title: string; alerts: AlertType[] };
export type RouteValues = Record<string, boolean>;
type Store = Pick<Storage, "getItem" | "setItem">;
export type RouteScope = "profile-5" | "settings-11";

export function routeName(event: string, channel: Channel) {
  return event + " · " + channel;
}

export function initialRoutes(groups: AlertGroup[], channels: readonly Channel[]): RouteValues {
  return Object.fromEntries(
    groups.flatMap((group) =>
      group.alerts.flatMap((event) =>
        channels.map((channel) => [
          routeName(event.name, channel),
          event.delivery.includes(channel),
        ]),
      ),
    ),
  );
}

function key(scope: RouteScope) {
  return "bricklane:" + scope + ":routes:v1";
}

export function restoreRoutes(scope: RouteScope, initial: RouteValues, storage?: Store) {
  try {
    const raw = (storage ?? window.sessionStorage).getItem(key(scope));
    if (!raw) return initial;
    const values: unknown = JSON.parse(raw);
    if (!values || typeof values !== "object" || Array.isArray(values)) return initial;
    const saved = values as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(initial).map(([name, enabled]) => [
        name,
        typeof saved[name] === "boolean" ? saved[name] : enabled,
      ]),
    ) as RouteValues;
  } catch {
    return initial;
  }
}

export function saveRoutes(scope: RouteScope, values: RouteValues, storage?: Store) {
  try {
    (storage ?? window.sessionStorage).setItem(key(scope), JSON.stringify(values));
  } catch {
    // Sandboxed previews can still update their mounted controls.
  }
}
