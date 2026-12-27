// The public links are placeholders. Resolve them inside the current preview,
// preserving both the preset and a carousel's position on return.
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import type { BlockProps } from "@/data/types";
import { contributors, release, type Story } from "./journal-data";
import { JournalLinks, useJournalLink, type JournalLink } from "./journal-links";
import { journalHref, readJournal } from "./journal-model";

function Archive({
  title,
  entries,
  listing,
}: {
  title: string;
  entries: Story[];
  listing: boolean;
}) {
  const to = useJournalLink();
  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <a
        {...to(title === "Blog" && !listing ? `story/${release.id}` : "blog")}
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground hover:underline"
      >
        <ArrowLeft className="size-4" />
        {title === "Blog" && !listing ? "Back to article" : "Back to blog"}
      </a>
      <h1 tabIndex={-1} className="mt-4 text-3xl font-semibold tracking-tight outline-none">
        {title}
      </h1>
      <div className="mt-6 divide-y border-y">
        {entries.map((story) => (
          <Item asChild key={story.id} className="group flex-nowrap rounded-none border-0 py-4">
            <a {...to(`story/${story.id}`)} aria-label={"Read " + story.title}>
              <ItemContent className="min-w-0">
                <div className="text-xs text-muted-foreground">
                  {story.category} · {contributors[story.author].name} · {story.minutes} min read
                </div>
                <ItemTitle className="line-clamp-none text-base group-hover:underline">
                  {story.title}
                </ItemTitle>
                <ItemDescription>{story.excerpt}</ItemDescription>
              </ItemContent>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
            </a>
          </Item>
        ))}
      </div>
    </div>
  );
}

export function Journal({
  block,
  children,
  reader: Reader,
}: BlockProps & {
  children?: ReactNode;
  reader: ComponentType<{ story: Story }>;
}) {
  const root = useRef<HTMLElement>(null);
  const restore = useRef<HTMLAnchorElement | null>(null);
  const [url, setUrl] = useState(() => window.location.href);
  const previous = useRef(url);
  const listing = children !== undefined;
  const view = readJournal(url, block.id, listing);
  const home = view.kind === "index";
  useEffect(() => {
    const sync = () => setUrl(window.location.href);
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);
  useLayoutEffect(() => {
    if (previous.current === url) return;
    previous.current = url;
    if (home && restore.current?.isConnected) {
      restore.current.focus({ preventScroll: true });
      restore.current.scrollIntoView({ block: "nearest", inline: "nearest" });
    } else {
      root.current
        ?.querySelector<HTMLElement>(":scope > [data-journal-page] h1")
        ?.focus({ preventScroll: true });
      root.current?.scrollIntoView({ block: "start" });
    }
  }, [url, home]);
  const to: JournalLink = (target) => ({
    href: journalHref(url, block.id, target, listing),
    onClick: (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      event.preventDefault();
      if (home) restore.current = event.currentTarget;
      const destination = journalHref(window.location.href, block.id, target, listing);
      if (window.location.href !== destination)
        window.history.pushState(window.history.state, "", destination);
      setUrl(destination);
    },
  });
  return (
    <JournalLinks.Provider value={to}>
      <section
        ref={root}
        aria-label={block.name}
        className="reui-reference relative min-h-svh w-full min-w-0"
      >
        {listing && (
          <div
            inert={!home}
            aria-hidden={!home}
            className={home ? undefined : "invisible absolute inset-x-0 top-0 h-0 overflow-hidden"}
          >
            {children}
          </div>
        )}
        {view.kind === "archive" && (
          <div data-journal-page>
            <Archive title={view.title} entries={view.entries} listing={listing} />
          </div>
        )}
        {view.kind === "story" && (
          <div data-journal-page>
            <Reader story={view.story} />
          </div>
        )}
      </section>
    </JournalLinks.Provider>
  );
}
