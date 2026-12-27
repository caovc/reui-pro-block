import { LayoutGrid, Palette, Puzzle } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import type { BlockProps } from "@/data/types";
import { BuilderGuide } from "./callout-guide";

const features = [
  {
    title: "600+ Blocks",
    icon: LayoutGrid,
    detail: "Ready-made sections for every surface you ship.",
  },
  {
    title: "shadcn Compatible",
    icon: Puzzle,
    detail: "Drop-in primitives that match your existing stack.",
  },
  { title: "Theme-Aware", icon: Palette, detail: "Source code that adapts to your design tokens." },
];

export default function ProofGrid({ block }: BlockProps) {
  return (
    <section
      aria-label={block.name}
      className="reui-reference flex min-h-dvh w-full flex-col items-center justify-center p-6 text-center"
    >
      <Badge size="lg" variant="secondary">
        Bricklane
      </Badge>
      <h2 className="mt-5 text-3xl leading-tight font-semibold tracking-tight text-balance sm:mt-6 sm:text-5xl">
        Ship Finished Interfaces
      </h2>
      <p className="mt-5 max-w-xl text-base leading-7 text-balance text-muted-foreground sm:mt-6 sm:text-lg sm:leading-8">
        Drop ready-made Bricklane sections into your product and ship a finished-looking interface
        without a redesign pass.
      </p>
      <Frame className="mt-10 grid w-full max-w-4xl text-start sm:mt-12 md:grid-cols-3">
        {features.map(({ title, icon: Icon, detail }) => (
          <FramePanel key={title}>
            <Item className="flex-col items-start gap-4 border-0 p-0">
              <ItemMedia>
                <IconTile variant="elevated">
                  <Icon className="size-4" aria-hidden="true" />
                </IconTile>
              </ItemMedia>
              <ItemContent className="gap-1.5">
                <ItemTitle className="line-clamp-none text-base font-semibold tracking-tight">
                  {title}
                </ItemTitle>
                <ItemDescription className="line-clamp-none leading-6">{detail}</ItemDescription>
              </ItemContent>
            </Item>
          </FramePanel>
        ))}
      </Frame>
      <div className="mt-10 flex flex-wrap justify-center gap-3 sm:mt-12">
        <BuilderGuide label="Browse Blocks" large />
        <BuilderGuide label="View Documentation" large />
      </div>
    </section>
  );
}
