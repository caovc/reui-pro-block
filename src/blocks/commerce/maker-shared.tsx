// Free ReUI Badge and Button with the same local actions as the other heroes.
import type { ReactNode } from "react";
import { ArrowUpRight, Blocks, Network, Share2, LayoutGrid } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { cn } from "@/lib/utils";
import { LaunchAction, type LaunchKind } from "./launch-actions";

export function Announcement({
  children,
  kind = "docs",
}: {
  children: ReactNode;
  kind?: LaunchKind;
}) {
  return (
    <LaunchAction
      kind={kind}
      variant="ghost"
      size="sm"
      className="h-auto max-w-full rounded-full px-0 py-0"
    >
      <Badge
        variant="outline"
        className="h-7 max-w-full gap-1.5 rounded-full px-2 text-sm font-medium"
      >
        <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
        <span className="truncate">{children}</span>
        <ArrowUpRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
      </Badge>
    </LaunchAction>
  );
}

export function RegistryActions({ large = false }: { large?: boolean }) {
  const LinkIcon = large ? Network : Share2;
  const BrowseIcon = large ? Blocks : LayoutGrid;
  const styling = cn("gap-1.5 px-2.5 text-sm", large ? "h-9" : "h-8");
  return (
    <div className="flex flex-wrap items-center gap-2">
      <LaunchAction kind="connect" className={styling}>
        <LinkIcon aria-hidden="true" />
        Connect MCP
      </LaunchAction>
      <LaunchAction kind="registry" variant="outline" className={styling}>
        <BrowseIcon aria-hidden="true" />
        Browse Registry
      </LaunchAction>
    </div>
  );
}

export function BrandGlyph({ src, className }: { src: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-4 shrink-0 bg-current", className)}
      style={{ mask: `url("${src}") center / contain no-repeat` }}
    />
  );
}
