import { ShieldCheck } from "lucide-react";
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/reui/frame";
import {
  Item,
  ItemActions,
  ItemGroup,
  ItemTitle,
  ItemDescription,
  ItemContent,
} from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableCell,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Choice } from "./grid-advanced-shared";
import {
  type Delivery,
  channels,
  alertChoice,
  alertGroups,
  recipientOptions,
  toggleChannel,
} from "./members-access-alerts-model";

export function AccessAlerts({
  value,
  onChange,
}: {
  value: Delivery;
  onChange: (next: Delivery) => void;
}) {
  return (
    <div className="grid min-w-0 gap-4">
      <Frame>
        <FrameHeader>
          <FrameTitle>Delivery</FrameTitle>
          <FrameDescription>Who hears about access changes</FrameDescription>
        </FrameHeader>
        <FramePanel className="p-0">
          <ItemGroup aria-label="Alert delivery" className="gap-0 divide-y">
            <Item role="listitem" className="min-h-18 rounded-none px-4">
              <ItemContent className="min-w-32">
                <ItemTitle>Recipients</ItemTitle>
                <ItemDescription>Gets every alert below</ItemDescription>
              </ItemContent>
              <ItemActions>
                <Choice
                  options={recipientOptions}
                  label="Alert recipients"
                  className="w-40"
                  value={value.recipients}
                  onChange={(recipients) => onChange({ ...value, recipients })}
                />
              </ItemActions>
            </Item>
            <Item role="listitem" className="min-h-18 rounded-none px-4">
              <ItemContent>
                <ItemTitle>Pause Routine Alerts</ItemTitle>
                <ItemDescription>Security alerts still go out</ItemDescription>
              </ItemContent>
              <ItemActions>
                <Switch
                  aria-label="Pause routine alerts"
                  checked={value.paused}
                  onCheckedChange={(paused) => onChange({ ...value, paused })}
                />
              </ItemActions>
            </Item>
          </ItemGroup>
        </FramePanel>
      </Frame>
      {alertGroups.map((group) => (
        <Frame key={group.name} className="min-w-0">
          <FrameHeader>
            <FrameTitle className="flex items-center gap-2">
              {group.critical && <ShieldCheck className="size-4 text-muted-foreground" />}
              {group.name}
            </FrameTitle>
            <FrameDescription>{group.description}</FrameDescription>
          </FrameHeader>
          <FramePanel className="p-0">
            <Table aria-label={group.name} className="w-full text-sm">
              <TableHeader>
                <TableRow>
                  <TableHead className="ps-3 text-xs sm:ps-4">Event</TableHead>
                  {channels.map((channel) => (
                    <TableHead
                      key={channel}
                      className="w-12 px-1 text-center text-xs last:pe-3 sm:last:pe-4"
                    >
                      {channel}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {Object.keys(group.events).map((event) => (
                  <TableRow key={event}>
                    <TableCell className="ps-3 wrap-anywhere whitespace-normal sm:ps-4">
                      {event}
                    </TableCell>
                    {channels.map((channel) => {
                      const choice = alertChoice(value, event, channel);
                      return (
                        <TableCell
                          key={channel}
                          className="px-1 py-0 text-center last:pe-3 sm:last:pe-4"
                        >
                          <label className="relative inline-flex size-9 items-center justify-center align-middle">
                            <Checkbox
                              aria-label={
                                event + " by " + channel + (choice.last ? ", the last channel" : "")
                              }
                              disabled={choice.disabled}
                              checked={choice.checked}
                              onCheckedChange={() => onChange(toggleChannel(value, event, channel))}
                            />
                          </label>
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </FramePanel>
        </Frame>
      ))}
    </div>
  );
}
