import { ArrowRight, ArrowUpRight, ExternalLink } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import cursor from "../application/assets/card-extended/cursor.svg";
import { LaunchAction } from "./launch-actions";

export function CatalogPill({
  text,
  layout,
}: {
  text: string;
  layout: "registry" | "features" | "brands";
}) {
  const Icon =
    layout === "registry" ? ExternalLink : layout === "brands" ? ArrowRight : ArrowUpRight;
  return (
    <Badge variant="outline" size="xl" radius="full" className="h-auto" asChild>
      <LaunchAction
        kind="registry"
        variant="outline"
        size={layout === "registry" ? "xs" : "sm"}
        className="gap-1.5 rounded-full px-2 text-sm font-medium shadow-none"
      >
        <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
        {text}
        <Icon aria-hidden="true" className="size-3" />
      </LaunchAction>
    </Badge>
  );
}

export function CursorIcon() {
  return <img alt="" src={cursor} width="16" height="16" className="brightness-0 invert" />;
}
