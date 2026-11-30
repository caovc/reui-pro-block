import { useMemo, useState, useRef, useLayoutEffect } from "react";
import { GolfFeedback } from "./golf-robot-fleet-context";
import { GolfRequestsPage } from "./golf-robot-fleet-operations-requests";
import { GolfRobotsPage } from "./golf-robot-fleet-operations-robots";
import { GolfCoursePage } from "./golf-robot-fleet-operations-course";
import { readGolfOperations, type GolfOperationsProps } from "./golf-robot-fleet-operations-model";
import type { GolfBook } from "./golf-robot-fleet-model";
import "./golf-robot-fleet-operations.css";
export function GolfOperationsPage(props: GolfOperationsProps) {
  const mainRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    mainRef.current?.scrollTo(0, 0);
  }, [props.path]);
  const operations = useMemo(() => readGolfOperations(props.book), [props.book]);
  const [error, setError] = useState("");
  const run = (action: () => GolfBook, notice: string) => {
    try {
      props.onChange(action(), notice);
      setError("");
      return true;
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Check the change and try again.");
      return false;
    }
  };
  const runtime = { ...props, operations, run };
  return (
    <main ref={mainRef} className="golf-ops" data-golf-operations={props.path.split("/")[1]}>
      <GolfFeedback />
      {error && (
        <p className="golf-ops-error" role="alert">
          {error}
          <button aria-label="Dismiss error" onClick={() => setError("")}>
            ×
          </button>
        </p>
      )}
      {props.path.startsWith("/requests") ? (
        <GolfRequestsPage {...runtime} />
      ) : props.path.startsWith("/robots") ? (
        <GolfRobotsPage {...runtime} />
      ) : (
        <GolfCoursePage {...runtime} />
      )}
    </main>
  );
}
