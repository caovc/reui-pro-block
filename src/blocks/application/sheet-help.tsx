/**
 * Adapted from ReUI's free c-input-group-4, c-scroll-area-1, c-item-4/7 and
 * c-kbd-2 examples. Copyright (c) 2025 Keenthemes Inc. MIT, see REUI-LICENSE.txt.
 * The guide reader and search across chord sequences use local demo content.
 */
import { useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Boxes,
  ChevronRight,
  CircleHelp,
  Database,
  FileUp,
  Keyboard,
  LifeBuoy,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { BlockMeta } from "@/data/types";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Field } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { filterGuides, filterShortcuts, guides } from "./sheet-help-model";

const icons = {
  workspace: Boxes,
  records: Database,
  access: ShieldCheck,
  launch: BookOpen,
  import: FileUp,
  rules: Sparkles,
};
const support = [
  ["directory", "Help center", CircleHelp],
  ["support", "Contact support", LifeBuoy],
  ["shortcuts", "Shortcuts", Keyboard],
  ["privacy", "Terms and privacy", ShieldCheck],
] as const;
type Topic = (typeof guides)[number]["id"] | (typeof support)[number][0];

const viewport = "min-h-0 min-w-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:block!";
const sectionTitle = "text-xs font-semibold tracking-wide text-muted-foreground uppercase";

function SearchField({
  value,
  change,
  commands,
}: {
  value: string;
  change: (value: string) => void;
  commands?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [explain, setExplain] = useState(false);
  return (
    <Field className="gap-1.5 px-4 py-3">
      <InputGroup>
        <InputGroupAddon>
          <Search aria-hidden />
        </InputGroupAddon>
        <InputGroupInput
          ref={input}
          aria-label={commands ? "Search keyboard shortcuts" : "Search help guides"}
          placeholder={commands ? "Search shortcuts" : "Search guides"}
          value={value}
          onChange={(event) => change(event.target.value)}
        />
        {value && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label="Clear search"
              onClick={() => {
                change("");
                input.current?.focus();
              }}
            >
              <X />
            </InputGroupButton>
          </InputGroupAddon>
        )}
        {!commands && (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              aria-label="Search scope"
              size="icon-xs"
              aria-expanded={explain}
              onClick={() => setExplain(!explain)}
            >
              <CircleHelp />
            </InputGroupButton>
          </InputGroupAddon>
        )}
      </InputGroup>
      {explain && (
        <p className="text-xs text-muted-foreground">
          Search guide titles, sections, descriptions and steps.
        </p>
      )}
    </Field>
  );
}

function NoResults({ commands = false }: { commands?: boolean }) {
  return (
    <Empty className="mx-4 gap-2 border py-8">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Search />
        </EmptyMedia>
        <EmptyTitle>No matching {commands ? "shortcuts" : "guides"}</EmptyTitle>
        <EmptyDescription>
          {commands
            ? "Try an action, a group or a key combination."
            : "Try a word such as access or import."}
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}

function ShortcutList() {
  const [query, setQuery] = useState("");
  const sections = filterShortcuts(query);
  return (
    <>
      <SearchField commands value={query} change={setQuery} />
      <ScrollArea className={viewport}>
        <div className="space-y-5 px-4 pt-1 pb-5">
          {!sections.length && <NoResults commands />}
          {sections.map(({ group, commands }) => (
            <section aria-label={group} key={group}>
              <h3 className={sectionTitle}>{group}</h3>
              <ItemGroup className="mt-2 gap-0.5">
                {commands.map(({ label, keys }) => (
                  <Item key={label} size="xs" className="flex-nowrap px-0 py-1">
                    <ItemContent className="min-w-0">
                      <ItemTitle className="text-sm font-normal whitespace-normal">
                        {label}
                      </ItemTitle>
                    </ItemContent>
                    <ItemActions className="flex-wrap justify-end gap-1">
                      {keys.map((chord, index) => (
                        <span key={index} className="flex items-center gap-1">
                          {index > 0 && <span className="text-xs text-muted-foreground">then</span>}
                          <KbdGroup>
                            {chord.map((key) => (
                              <Kbd key={key}>{key}</Kbd>
                            ))}
                          </KbdGroup>
                        </span>
                      ))}
                    </ItemActions>
                  </Item>
                ))}
              </ItemGroup>
            </section>
          ))}
        </div>
      </ScrollArea>
    </>
  );
}

function TopicDetails({ topic }: { topic: Topic }) {
  const guide = guides.find((entry) => entry.id === topic);
  if (guide)
    return (
      <article className="space-y-4">
        <h3 className="text-lg font-semibold">{guide.title}</h3>
        <p className="text-sm text-muted-foreground">{guide.summary}</p>
        <ol className="list-decimal space-y-3 pl-5 text-sm leading-6 marker:text-muted-foreground">
          {guide.steps.map((step) => (
            <li key={step} className="pl-1">
              {step}
            </li>
          ))}
        </ol>
      </article>
    );
  if (topic === "support")
    return (
      <article className="space-y-3 text-sm leading-6">
        <h3 className="text-lg font-semibold">Contact support</h3>
        <p>
          For access issues, contact your workspace administrator. Include the project name and the
          role you need.
        </p>
        <p>
          For a display issue, include the screen name, device and steps that led to the problem.
          Remove private data from screenshots.
        </p>
        <p className="text-muted-foreground">
          This preview has no support inbox. It does not send messages.
        </p>
      </article>
    );
  if (topic === "privacy")
    return (
      <article className="space-y-3 text-sm leading-6">
        <h3 className="text-lg font-semibold">Terms and privacy</h3>
        <p>
          These guides describe a sample workspace. Search runs in this panel, and your search
          clears when you close it.
        </p>
        <p>
          Use sample information for walkthroughs. Your organization sets access and retention rules
          for its own workspace.
        </p>
      </article>
    );
  return (
    <article className="space-y-3 text-sm leading-6">
      <h3 className="text-lg font-semibold">Help center</h3>
      <p>
        Start with the launch checklist to prepare a new workspace. Use the permissions guide before
        sharing a project.
      </p>
      <p>
        For existing projects, search for CSV, fields or triggers. Open Shortcuts for the keys used
        in this example dashboard.
      </p>
    </article>
  );
}

export default function HelpSheet({ block }: { block: BlockMeta }) {
  const [topic, setTopic] = useState<Topic>();
  const [query, setQuery] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const previous = useRef<Topic | undefined>(undefined);
  const results = filterGuides(query);
  useLayoutEffect(() => {
    const area = root.current;
    if (!area) return;
    if (topic) {
      area.querySelector<HTMLButtonElement>("[data-back]")?.focus();
    } else if (previous.current) {
      area.querySelector<HTMLButtonElement>(`[data-topic="${previous.current}"]`)?.focus();
    }
    previous.current = topic;
  }, [topic]);

  if (block.id === "sheet-3") return <ShortcutList />;
  return (
    <div ref={root} className="flex min-h-0 min-w-0 flex-1 flex-col">
      {topic ? (
        <>
          <div className="px-3 pt-3">
            <Button
              data-back
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setTopic(undefined)}
            >
              <ArrowLeft /> Back to guides
            </Button>
          </div>
          {topic === "shortcuts" ? (
            <ShortcutList />
          ) : (
            <ScrollArea className={viewport}>
              <div className="p-4">
                <TopicDetails topic={topic} />
              </div>
            </ScrollArea>
          )}
        </>
      ) : (
        <TooltipProvider>
          <SearchField value={query} change={setQuery} />
          <ScrollArea className={viewport}>
            <div className="space-y-5 px-4 pt-1 pb-4">
              {results.length === 0 && <NoResults />}
              {["Suggested", "Getting started"].map((group) => {
                const entries = results.filter((entry) => entry.group === group);
                if (!entries.length) return null;
                return (
                  <section key={group} aria-label={group}>
                    <h3 className="mb-2.5 text-sm font-medium">{group}</h3>
                    <ItemGroup className="gap-2">
                      {entries.map((entry) => {
                        const Icon = icons[entry.id];
                        return (
                          <Item
                            key={entry.id}
                            asChild
                            variant="outline"
                            size="xs"
                            className="flex-nowrap gap-3 py-2.5 text-left hover:bg-muted/50"
                          >
                            <button
                              data-topic={entry.id}
                              type="button"
                              aria-label={entry.title}
                              onClick={() => setTopic(entry.id)}
                            >
                              <ItemMedia
                                variant="icon"
                                className="size-8 rounded-lg border bg-background"
                              >
                                <Icon className="size-4" />
                              </ItemMedia>
                              <ItemContent className="min-w-0 gap-1">
                                <ItemTitle className="flex-wrap">
                                  {entry.title}
                                  {"badge" in entry && (
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Badge
                                          size="sm"
                                          variant={
                                            entry.id === "workspace"
                                              ? "success-light"
                                              : entry.id === "rules"
                                                ? "warning-light"
                                                : "info-light"
                                          }
                                        >
                                          {entry.badge}
                                        </Badge>
                                      </TooltipTrigger>
                                      <TooltipContent>{entry.note}</TooltipContent>
                                    </Tooltip>
                                  )}
                                </ItemTitle>
                                <ItemDescription className="line-clamp-none text-xs leading-4">
                                  {entry.summary}
                                </ItemDescription>
                              </ItemContent>
                              <ItemActions className="max-sm:hidden">
                                <ChevronRight className="size-4 text-muted-foreground" />
                              </ItemActions>
                            </button>
                          </Item>
                        );
                      })}
                    </ItemGroup>
                  </section>
                );
              })}
            </div>
          </ScrollArea>
          <footer className="grid shrink-0 gap-0.5 border-t px-3 py-2">
            {support.map(([id, label, Icon]) => (
              <Button
                data-topic={id}
                key={id}
                type="button"
                variant="ghost"
                className="justify-start font-normal"
                onClick={() => setTopic(id)}
              >
                <Icon className="text-muted-foreground" />
                {label}
              </Button>
            ))}
          </footer>
        </TooltipProvider>
      )}
    </div>
  );
}
