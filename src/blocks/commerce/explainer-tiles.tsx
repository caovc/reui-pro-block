import { useId } from "react";
import {
  Blocks,
  Boxes,
  CircleDot,
  CodeXml,
  Columns3,
  Command,
  Compass,
  Database,
  FileCode2,
  Grid2X2,
  LayoutGrid,
  Palette,
  Rocket,
  Settings2,
  Shapes,
  Workflow,
} from "lucide-react";
import { BrandGlyph } from "@/components/brand-mark";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import type { BlockProps } from "@/data/types";
import { Highlights, StartBuilding } from "./explainer-adoption";
import { Docs, ReadingLinks, Registry } from "./explainer-resources";
import "./explainer-tiles.css";

const cards = [
  {
    title: "Set up Bricklane",
    detail: "Choose your project settings and the tools your team will use.",
    icons: [BrandGlyph, Blocks, CodeXml, Workflow],
    action: <StartBuilding closer footer />,
  },
  {
    title: "Find components",
    detail: "Browse the registry for a layout and try its controls.",
    icons: [Compass, Grid2X2, CircleDot, Shapes, Command],
    action: (
      <Registry
        trigger={
          <Button variant="outline" size="sm" className="w-full shadow-none">
            Explore Components
          </Button>
        }
      />
    ),
  },
  {
    title: "Customize",
    detail: "Edit the styles, labels and interactions in your project.",
    icons: [Palette, Settings2, Database, FileCode2, Columns3],
    action: (
      <Docs
        trigger={
          <Button variant="outline" size="sm" className="w-full shadow-none">
            Read Documentation
          </Button>
        }
      />
    ),
  },
  {
    title: "Ship your UI",
    detail: "Connect the pieces and check that the full screen works.",
    icons: [Rocket, Boxes, LayoutGrid, CodeXml, Blocks],
    action: <StartBuilding footer />,
  },
];

const positions = [
  { x: 192, y: 78, color: "#fff" },
  { x: 333, y: 51, color: "#f79038" },
  { x: 239, y: 159, color: "#53d5ad" },
  { x: 51, y: 105, color: "#ad75ff" },
  { x: 145, y: -3, color: "#e44179" },
];

// The artwork is drawn locally from an original diamond lattice, the
// Bricklane glyph and Lucide icons. Each card has its own gradient IDs.
function TileScene({ index }: { index: number }) {
  const id = useId();
  const { icons } = cards[index];
  return (
    <div aria-hidden="true" className="explainer-scene">
      <svg viewBox="0 0 384 166" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern
            id={id + "-grid"}
            width="94"
            height="54"
            patternUnits="userSpaceOnUse"
            x="4"
            y="-3"
          >
            <path d="M0 27 47 0 94 27 47 54Z" stroke="#202020" strokeWidth="1.4" fill="none" />
          </pattern>
          <linearGradient id={id + "-light"}>
            <stop stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.17" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="384" height="166" fill={"url(#" + id + "-grid)"} />
        {icons.map((Icon, slot) => {
          const { x, y } = positions[slot];
          const color = slot ? positions[1 + ((slot - 1 + index) % 4)].color : "#fff";
          return (
            <g key={slot} transform={"translate(" + x + "," + y + ")"}>
              <g className="explainer-tile" style={{ animationDelay: -(slot + index) * 1.2 + "s" }}>
                <path
                  d="M-44 0v32q0 3 4 5l35 20q5 3 10 0l35-20q4-2 4-5V0Z"
                  stroke="#363636"
                  fill="#080808"
                />
                <path
                  d="M-40-5 -5-25Q0-28 5-25L40-5Q48 0 40 5L5 25Q0 28-5 25L-40 5Q-48 0-40-5Z"
                  stroke="#393939"
                  fill="#090909"
                />
                <g color={color} transform="scale(1 .64) rotate(45) translate(-17 -17)">
                  {/* Keep nested SVGs in the tile's coordinate system. The brand
                      glyph has a viewBox but no intrinsic width or height. */}
                  <svg width="34" height="34" viewBox="0 0 24 24">
                    <Icon />
                  </svg>
                </g>
              </g>
            </g>
          );
        })}
        <rect
          x="-140"
          y="0"
          width="124"
          height="166"
          fill={"url(#" + id + "-light)"}
          className="explainer-light"
          style={{ animationDelay: 1.1 * index + "s" }}
        />
      </svg>
    </div>
  );
}

export default function OnboardingTiles({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="reui-reference @container px-4 py-12">
      <div className="mx-auto grid max-w-7xl gap-8">
        <header className="grid items-end gap-8 @5xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="grid gap-4">
            <Badge size="xl" radius="full" variant="secondary" className="h-7">
              <CodeXml className="size-3.5" />
              How It Works
            </Badge>
            <h2 className="text-3xl font-semibold @3xl:text-4xl">Build with Bricklane</h2>
            <div className="flex flex-col gap-8 @6xl:flex-row @6xl:items-end @6xl:justify-between">
              <p className="max-w-xl text-muted-foreground">
                Choose your tools, find a starting point and adapt the source to build a screen for
                your team.
              </p>
              <ReadingLinks />
            </div>
          </div>
          <Highlights />
        </header>
        <ol aria-label="Onboarding steps" className="grid gap-8 @xl:grid-cols-2 @6xl:grid-cols-4">
          {cards.map(({ title, detail, action }, index) => (
            <li key={title}>
              <Card className="h-full rounded-2xl pt-0">
                <TileScene index={index} />
                <CardContent className="flex-1 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-medium">{title}</h3>
                    <Badge variant="secondary" radius="full" size="lg">
                      Step {index + 1}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground">{detail}</p>
                </CardContent>
                <CardFooter>{action}</CardFooter>
              </Card>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
