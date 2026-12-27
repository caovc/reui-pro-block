// ReUI c-table-1 and c-checkbox-1. Group names and channel names, not
// positions in the current tab, identify each editable preference.
import { Bell, Mail } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  routeName,
  type AlertGroup,
  type Channel,
  type RouteValues,
} from "./preferences-digest-model";

export function NotificationTable({
  group,
  channels,
  values,
  change,
  detailed = false,
}: {
  group: AlertGroup;
  channels: readonly Channel[];
  values: RouteValues;
  change: (name: string, value: boolean) => void;
  detailed?: boolean;
}) {
  return (
    <Table aria-label={group.title} className={cn(detailed && "min-w-[43rem]")}>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead
            scope="col"
            className={cn("w-full font-semibold whitespace-normal", detailed && "h-11 px-5")}
          >
            {group.title}
          </TableHead>
          {channels.map((channel) => {
            const Icon = channel === "Email" ? Mail : Bell;
            return (
              <TableHead
                scope="col"
                key={channel}
                className={cn(
                  "text-center text-xs text-muted-foreground",
                  detailed ? "min-w-36 last:pe-7" : "max-[360px]:px-1",
                )}
              >
                <span className="inline-flex items-center gap-1.5 align-middle">
                  {detailed && <Icon className="size-4" />}
                  {channel}
                </span>
              </TableHead>
            );
          })}
        </TableRow>
      </TableHeader>
      <TableBody>
        {group.alerts.map((event) => (
          <TableRow key={event.name}>
            <TableCell
              className={cn("whitespace-normal", detailed && "px-5 py-3.5 whitespace-nowrap")}
            >
              <span className={cn(detailed && "font-medium")}>{event.name}</span>
              {event.detail && (
                <p className="mt-1 text-xs leading-[18px] text-muted-foreground">{event.detail}</p>
              )}
            </TableCell>
            {channels.map((channel) => {
              const name = routeName(event.name, channel);
              return (
                <TableCell
                  key={channel}
                  className={cn("text-center", !detailed && "max-[360px]:px-1")}
                >
                  <Checkbox
                    aria-label={name}
                    checked={values[name]}
                    onCheckedChange={(checked) => change(name, checked === true)}
                    className={cn("mx-auto after:-inset-x-2", detailed && "last:me-auto")}
                  />
                </TableCell>
              );
            })}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
