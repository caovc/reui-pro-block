import { useMemo, useState } from "react";
import {
  readGolfAdmin,
  type GolfAdminProps,
  type GolfAdminChange,
} from "./golf-robot-fleet-admin-model";
import { GolfAdminEvents } from "./golf-robot-fleet-admin-events";
import { GolfAdminAlerts } from "./golf-robot-fleet-admin-alerts";
import { GolfAdminSettings } from "./golf-robot-fleet-admin-settings";
import { GolfFeedback } from "./golf-robot-fleet-context";
import "./golf-robot-fleet-admin.css";

export function GolfAdminPage(props: GolfAdminProps) {
  const admin = useMemo(() => readGolfAdmin(props.book), [props.book]);
  const [error, setError] = useState("");
  const run = (action: () => GolfAdminChange) => {
    try {
      const result = action();
      props.onChange(result.book, result.notice);
      setError("");
      return true;
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Check this change and try again.");
      return false;
    }
  };
  const runtime = { ...props, admin, run, error, clearError: () => setError("") };
  const page = props.path.startsWith("/settings")
    ? "settings"
    : props.path.startsWith("/alerts")
      ? "alerts"
      : "events";
  return (
    <main className="golf-admin" data-golf-admin={page}>
      <GolfFeedback />
      {error && (
        <p role="alert" className="golf-admin-error golf-admin-page-error">
          {error}
        </p>
      )}
      {page === "events" ? (
        <GolfAdminEvents {...runtime} />
      ) : page === "alerts" ? (
        <GolfAdminAlerts {...runtime} />
      ) : (
        <GolfAdminSettings {...runtime} />
      )}
    </main>
  );
}
