// Follows the free ReUI AvatarGroup and Rating examples, with fictional makers.
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { LaunchConsole } from "./launch-console";
import { LaunchAction, LaunchRating } from "./launch-actions";
import { Announcement, BrandGlyph } from "./maker-shared";
import cursor from "../application/assets/card-extended/cursor.svg";
import figma from "./assets/invite/figma.svg";
import "../reference.css";

const makers = [
  "Ari Clarke",
  "Sam Bell",
  "Lee Rowan",
  "Jia Chen",
  "Mel Hunt",
  "Kit Lee",
  "Dev Roy",
];

export default function CreatorCommunity() {
  const [expanded, setExpanded] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const preview = useRef<HTMLElement>(null);
  function explore() {
    setExpanded(true);
    requestAnimationFrame(() => {
      preview.current?.focus({ preventScroll: true });
      preview.current?.scrollIntoView({ block: "start" });
    });
  }
  return (
    <>
      <section
        aria-label="Creator community"
        className="reui-reference flex min-h-svh flex-col items-center justify-center gap-6 px-4 py-12 text-center"
      >
        <Announcement>Agent Skills Available</Announcement>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl sm:leading-[1.05]">
          First-class shadcn
          <br />
          for AI agents
        </h1>
        <p className="max-w-2xl text-base leading-6 text-muted-foreground">
          Browse a curated registry of components, blocks, templates, MCP tools, and Agent Skills
          for developers and AI agents building modern interfaces.
        </p>
        <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-3">
          <AvatarGroup aria-label="Example contributors" className="-space-x-2">
            {makers.map((name) => (
              <Avatar key={name} title={name} className="size-8">
                <AvatarFallback className="text-sm font-normal text-muted-foreground">
                  {name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
            ))}
          </AvatarGroup>
          <LaunchRating compact />
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <LaunchAction kind="registry" variant="outline" className="h-8 gap-1.5 px-2.5 text-sm">
            <BrandGlyph src={figma} className="text-violet-500" />
            Preview in Figma
          </LaunchAction>
          <LaunchAction kind="request" className="h-8 gap-1.5 px-2.5 text-sm">
            <BrandGlyph src={cursor} />
            Start with Cursor
          </LaunchAction>
        </div>
        <Button
          type="button"
          ref={opener}
          variant="ghost"
          aria-controls={expanded ? "community-preview" : undefined}
          aria-expanded={expanded}
          onClick={explore}
          className="h-8 gap-1.5 text-sm text-muted-foreground"
        >
          <ArrowDown aria-hidden="true" />
          Scroll Down
        </Button>
      </section>
      {expanded && (
        <section
          ref={preview}
          id="community-preview"
          tabIndex={-1}
          aria-label="Registry preview"
          className="reui-reference mx-auto grid max-w-4xl gap-4 px-4 py-8 outline-none"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold tracking-tight">Registry preview</h2>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setExpanded(false);
                opener.current?.focus({ preventScroll: true });
                opener.current?.scrollIntoView({ block: "center" });
              }}
            >
              <ArrowUp />
              Back to top
            </Button>
          </div>
          <LaunchConsole view="overview" interactive className="border shadow-sm" />
        </section>
      )}
    </>
  );
}
