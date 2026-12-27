import { LaunchConsole } from "./launch-console";

export function ConsolePreview() {
  return (
    <div className="callout-mesh relative aspect-4/3 w-full overflow-hidden rounded-xl">
      <div className="absolute inset-x-[6.25%] top-[8.333%] rounded-md ring-6 ring-white/25">
        <LaunchConsole view="analytics" interactive />
        <div
          className="callout-plots pointer-events-none absolute start-1/6 top-1/5 h-[43%] w-5/6"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
