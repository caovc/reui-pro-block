import type { BlockProps } from "@/data/types";
import FinalNavbarBlock from "./navbar-variants/final-bars";
import DeveloperNavbarBlock from "./navbar-variants/developer";
import PublishingNavbarBlock from "./navbar-variants/publishing";
import ToolbarNavbarBlock from "./navbar-variants/toolbars";
import RefinedNavbarBlock from "./navbar-variants/first-run";

export function NavBlock({ block }: BlockProps) {
  switch (block.id) {
    case "navbar-1":
    case "navbar-2":
    case "navbar-3":
      return <RefinedNavbarBlock block={block} />;
    case "navbar-4":
    case "navbar-5":
    case "navbar-6":
      return <ToolbarNavbarBlock block={block} />;
    case "navbar-7":
    case "navbar-8":
    case "navbar-9":
      return <PublishingNavbarBlock block={block} />;
    case "navbar-10":
    case "navbar-11":
      return <DeveloperNavbarBlock block={block} />;
    case "navbar-12":
    case "navbar-13":
      return <FinalNavbarBlock block={block} />;
    default:
      throw new Error("Unknown navbar block " + block.id);
  }
}
