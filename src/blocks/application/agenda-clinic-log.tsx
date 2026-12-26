import { Calendar, Clock, Pencil, Tag, Trash2, X } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { actions, chairs, type HistoryRow } from "./agenda-clinic-model";
import { clock } from "./agenda-model";

const icons = {
  Booked: Calendar,
  Rescheduled: Clock,
  Status: Tag,
  Cancelled: X,
  Updated: Pencil,
  Deleted: Trash2,
};
export function ClinicHistory({ rows }: { rows: HistoryRow[] }) {
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
      <header className="flex items-center justify-between gap-3 border-b px-4 py-2">
        <div className="flex shrink-0 flex-wrap items-center gap-2 max-[350px]:flex-col">
          <h2 className="text-sm font-medium">Recent Actions</h2>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {rows.length} actions
          </p>
        </div>
        <div className="flex min-w-0 flex-wrap justify-end gap-1.5">
          {actions.map((action) => {
            const count = rows.filter((row) => row.action === action).length;
            return (
              count > 0 && (
                <Badge key={action} variant="outline" size="sm">
                  {action} {count}
                </Badge>
              )
            );
          })}
        </div>
      </header>
      <ol className="divide-y px-4">
        {rows.map(({ visit, action, at, message }) => {
          const Icon = icons[action];
          const tone =
            action === "Cancelled" || action === "Deleted"
              ? "text-rose-600 dark:text-rose-300"
              : action === "Rescheduled"
                ? "text-amber-600 dark:text-amber-300"
                : action === "Booked"
                  ? "text-violet-600 dark:text-violet-300"
                  : "text-foreground";
          return (
            <li key={at.toISOString()} className="flex min-w-0 items-start gap-3 py-3">
              <IconTile size="sm" variant="soft" className={tone}>
                <Icon />
              </IconTile>
              <div className="grid min-w-0 flex-1 grid-cols-1 gap-0.5">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="truncate font-medium">{visit.title}</span>
                  <Badge size="sm" variant="secondary" className={tone}>
                    {action}
                  </Badge>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {visit.data.code} · {chairs.find((chair) => chair.id === visit.resourceId)?.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {visit.data.service} · {message}
                </p>
              </div>
              <time className="shrink-0 text-xs text-muted-foreground" dateTime={at.toISOString()}>
                {clock(at)}
              </time>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
