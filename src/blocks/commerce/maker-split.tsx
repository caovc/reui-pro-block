// The staffing example uses a live ReUI dashboard, without an external cover photo.
import { LaunchAction } from "./launch-actions";
import { LaunchConsole } from "./launch-console";
import { Announcement } from "./maker-shared";
import "../reference.css";

export default function SplitHeader() {
  return (
    <section
      aria-labelledby="staffing-title"
      className="reui-reference mx-auto flex w-full max-w-[83rem] flex-col gap-8 px-4 py-12 sm:px-6"
    >
      <header className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
        <div className="flex min-w-0 flex-col items-start gap-4">
          <Announcement kind="registry">Explore Bricklane Blocks</Announcement>
          <h1
            id="staffing-title"
            className="text-3xl leading-[1.05] font-semibold tracking-tight sm:text-5xl xl:text-6xl"
          >
            Design-ready shadcn
            <br />
            <span className="text-muted-foreground">MCP native</span>
          </h1>
        </div>
        <div className="max-w-md space-y-4">
          <p className="text-base leading-6 text-muted-foreground">
            Build faster with ready-to-use blocks, MCP support, and a curated shadcn registry.
          </p>
          <div className="flex flex-wrap gap-2">
            <LaunchAction kind="plans" className="h-8 px-2.5 text-sm">
              Buy Now
            </LaunchAction>
            <LaunchAction kind="registry" variant="outline" className="h-8 px-2.5 text-sm">
              Explore
            </LaunchAction>
          </div>
        </div>
      </header>
      <div className="relative isolate aspect-[1.6] w-full overflow-hidden rounded-2xl border bg-gradient-to-br from-cyan-50/50 via-background to-indigo-50/70 dark:from-cyan-950/50 dark:to-indigo-950/30">
        <LaunchConsole
          view="staffing"
          interactive
          className="absolute inset-x-[6.25%] top-[10%] aspect-[1.4] w-[87.5%] rounded-xl border shadow-xl"
        />
      </div>
    </section>
  );
}
