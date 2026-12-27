import { Blocks, CodeXml } from "lucide-react";
import type { BlockProps } from "@/data/types";
import { LaunchActions } from "./launch-actions";
import { LaunchConsole } from "./launch-console";
import { Split, StatusBadge } from "./launch-layout";
import { photos } from "./shared";

export default function PeopleHero({ block }: BlockProps) {
  return (
    <Split block={block}>
      <div className="grid gap-6">
        <StatusBadge>Bricklane is live</StatusBadge>
        <h1 className="text-4xl leading-tight font-semibold tracking-[-0.035em] @5xl:text-6xl">
          Modern React UI
          <span className="block text-muted-foreground">built for agents</span>
        </h1>
        <p className="max-w-[38rem] text-muted-foreground">
          Give your team and its coding agents the same set of working examples, typed controls and
          reusable patterns for the next project.
        </p>
        <ul className="grid gap-3 text-muted-foreground">
          <li className="flex items-center gap-2">
            <CodeXml className="size-5 text-foreground" />
            TypeScript support
          </li>
          <li className="flex items-center gap-2">
            <Blocks className="size-5 text-foreground" />
            Shared components
          </li>
        </ul>
        <LaunchActions primary="Get All-access" secondary="Browse Blocks" />
      </div>
      <div className="launch-photo grid aspect-4/3 place-items-center">
        <img src={photos.coast} alt="" />
        <LaunchConsole
          view="people"
          interactive
          className="w-[87.5%] shadow-xl ring-1 ring-white/30"
        />
      </div>
    </Split>
  );
}
