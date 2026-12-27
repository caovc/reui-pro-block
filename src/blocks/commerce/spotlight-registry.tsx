import type { BlockProps } from "@/data/types";
import figma from "./assets/invite/figma.svg";
import { Components, Connections, Overview } from "./explainer-tour";
import { LaunchAction, LaunchRating } from "./launch-actions";
import { CatalogPill, CursorIcon } from "./spotlight-links";
import { SpotlightTour } from "./spotlight-tour";
import { Documentation, Installs, Templates, Workflows } from "./spotlight-workspaces";

export default function RegistryHero({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="reui-reference @container w-full px-4 py-12">
      <div className="mx-auto grid max-w-7xl gap-12 lg:gap-16">
        <header className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex max-w-xl flex-col items-start gap-4">
            <CatalogPill layout="registry" text="Browse Bricklane Blocks" />
            <h1 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl sm:leading-tight">
              The complete shadcn registry for building modern{" "}
              <mark className="rounded-md bg-amber-300 px-1.5 text-amber-950 box-decoration-clone">
                Next.js apps
              </mark>{" "}
              with AI agents
            </h1>
            <p className="max-w-lg text-base text-muted-foreground">
              Build faster with ready-made blocks, MCP support, and a curated shadcn registry.
            </p>
          </div>
          <div className="flex flex-col items-start gap-6">
            <LaunchRating compact />
            <div className="flex flex-wrap gap-2">
              <LaunchAction kind="request" size="default">
                <CursorIcon /> Open in Cursor
              </LaunchAction>
              <LaunchAction variant="outline" kind="registry" size="default">
                <img alt="" src={figma} width="16" height="16" className="dark:invert" />
                View in Figma
              </LaunchAction>
            </div>
          </div>
        </header>
        <SpotlightTour
          steps={[
            {
              title: "Overview",
              view: "overview",
              screen: <Overview footer={<Installs />} />,
              caption: "Registry overview",
            },
            {
              title: "Components",
              view: "components",
              screen: <Components expanded />,
              caption: "Component categories",
            },
            {
              title: "Workflows",
              view: "installation",
              screen: <Workflows />,
              caption: "Agent workflows",
            },
            {
              title: "Integrations",
              view: "connections",
              screen: <Connections expanded />,
              caption: "Sample integrations",
            },
            {
              title: "Templates",
              view: "components",
              screen: <Templates />,
              caption: "Template gallery",
            },
            {
              title: "Docs",
              view: "overview",
              screen: <Documentation />,
              caption: "Documentation preview",
            },
          ]}
        />
      </div>
    </section>
  );
}
