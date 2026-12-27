import { contributors, release, sliderStories, stories, type Story } from "./journal-data.ts";

export type Destination =
  | "blog"
  | "archive"
  | `story/${string}`
  | `category/${string}`
  | `author/${string}`;
type JournalView =
  | { kind: "index" }
  | { kind: "story"; story: Story }
  | { kind: "archive"; title: string; entries: Story[] };

export function readJournal(url: string, scope: string, listing: boolean): JournalView {
  const initial: JournalView = listing ? { kind: "index" } : { kind: "story", story: release };
  const requested = new URL(url).searchParams.get("journal");
  if (!requested?.startsWith(scope + "/")) return initial;
  const destination = requested.slice(scope.length + 1);
  if (destination === "archive" || (!listing && destination === "blog"))
    return { kind: "archive", title: "Blog", entries: stories };
  const [kind, id, extra] = destination.split("/");
  if (!id || extra !== undefined) return initial;
  if (kind === "story") {
    const story = stories.find((entry) => entry.id === id);
    if (story) return { kind: "story", story };
  }
  if (kind === "author" || kind === "category") {
    const entries = stories.filter((entry) => entry[kind] === id);
    if (entries.length)
      return {
        kind: "archive",
        title: kind === "author" ? "More from " + contributors[entries[0].author].name : id,
        entries,
      };
  }
  return initial;
}

// The outer preview owns the entire hash, including its encoded theme preset.
// A scoped search parameter lets a copied article URL open the same local view.
export function journalHref(
  url: string,
  scope: string,
  destination: Destination,
  listing: boolean,
) {
  const next = new URL(url);
  if (listing && destination === "blog") next.searchParams.delete("journal");
  else next.searchParams.set("journal", scope + "/" + destination);
  return next.href;
}

export function readNext(story: Story, feature = false) {
  if (story === release && feature) return sliderStories.slice(1, 3);
  return stories
    .filter((entry) => entry.id !== story.id)
    .sort((a, b) => Number(b.category === story.category) - Number(a.category === story.category))
    .slice(0, 2);
}

// With one article per snap, Embla exposes N - visible + 1 scroll positions.
// Reading the measured snap count also covers resize and a partially filled rail.
export function visibleStories(total: number, snaps: number, selected: number) {
  const visible = Math.max(1, total - Math.max(1, snaps) + 1);
  const start = Math.max(0, Math.min(selected, total - visible));
  const end = Math.min(total, start + visible);
  return {
    start,
    end,
    label: total
      ? "Showing articles " + (start + 1) + " to " + end + " of " + total
      : "No articles",
    value: total ? (end * 100) / total : 0,
  };
}
