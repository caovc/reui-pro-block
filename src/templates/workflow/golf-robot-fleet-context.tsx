import { createContext, useContext, type ReactNode } from "react";
import { ChevronRight, Sparkles, Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

type GolfShellActions = {
  message: string;
  canUndo: boolean;
  undo: () => void;
  dismissNotice: () => void;
  openBeacon: (element: HTMLElement) => void;
};
const GolfShellContext = createContext<GolfShellActions | null>(null);

export function GolfShellProvider({
  value,
  children,
}: {
  value: GolfShellActions;
  children: ReactNode;
}) {
  return <GolfShellContext.Provider value={value}>{children}</GolfShellContext.Provider>;
}

/** Normal flow keeps feedback clear of map, navigation and page controls. */
export function GolfFeedback() {
  const actions = useContext(GolfShellContext);
  if (!actions?.message) return null;
  return (
    <div className="golf-notice">
      <p role="status">{actions.message}</p>
      {actions.canUndo && (
        <Button size="xs" variant="ghost" aria-label="Undo club change" onClick={actions.undo}>
          <Undo2 />
          Undo
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label="Dismiss club notice"
        onClick={actions.dismissNotice}
      >
        <X />
      </Button>
    </div>
  );
}

export function GolfBeaconButton({ className = "" }: { className?: string }) {
  const actions = useContext(GolfShellContext);
  if (!actions) return null;
  return (
    <Button
      variant="ghost"
      className={`golf-beacon-trigger ${className}`}
      onClick={(event) => actions.openBeacon(event.currentTarget)}
    >
      <span>
        <Sparkles />
      </span>
      <span>
        <strong>Beacon</strong>
        <small>Ask about the club, the course or the robots</small>
      </span>
      <ChevronRight />
    </Button>
  );
}
