import { cn } from "@/lib/utils";
import { Components, Connections, Installation, Overview } from "./explainer-tour";
import { Analytics, People, Staffing } from "./explainer-workspace";
import { LaunchZoom, type ConsoleView } from "./launch-console-dialog";
import { SecurityReport } from "./launch-security-report";
import "./launch-console.css";

export { LaunchZoom };
export type { ConsoleView };

const screens = {
  analytics: [Analytics, "Sales analytics and orders"],
  staffing: [Staffing, "Crew coverage and demand"],
  people: [People, "People dashboard and calendar"],
  security: [SecurityReport, "Security operations report"],
  overview: [Overview, "Registry overview"],
  components: [Components, "Component categories"],
  installation: [Installation, "Sample installation list"],
  connections: [Connections, "Sample integrations"],
} as const;

// One labelled thumbnail with no nested keyboard stops. The original
// interactive demo remains available from a separate full-size dialog.
export function LaunchConsole({
  view,
  className,
  interactive = false,
  onOpenChange,
}: {
  view: ConsoleView;
  className?: string;
  interactive?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [Screen, name] = screens[view];
  return (
    <div
      className={cn(
        "relative aspect-[1.4] w-full overflow-hidden rounded-md bg-background",
        className,
      )}
    >
      <div role="img" aria-label={name} className="launch-canvas absolute inset-0">
        <Screen />
      </div>
      {interactive && <LaunchZoom view={view} onOpenChange={onOpenChange} />}
    </div>
  );
}
