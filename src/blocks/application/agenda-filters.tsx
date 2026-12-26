import type { ReactNode } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldLabel } from "@/components/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toggleValue } from "./agenda-model";

type Choice = { id: string; title: string; caption?: string; initials?: string; color?: string };
export function AgendaFilter({
  label,
  title,
  items,
  value,
  onChange,
  defaults,
  children,
}: {
  label: string;
  title: string;
  items: Choice[];
  value: string[];
  onChange: (next: string[]) => void;
  defaults?: string[];
  children: ReactNode;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={label}
          className="gap-1.5 px-2 max-[350px]:px-1.5"
        >
          {children}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className={
          "reui-reference flex max-h-[min(70svh,24rem)] flex-col gap-0 p-1 " +
          (defaults ? "w-64" : "w-48")
        }
      >
        <h3 className="px-2 py-1 text-xs font-medium text-muted-foreground">{title}</h3>
        <div className="min-h-0 overflow-y-auto overscroll-contain">
          {items.map((item) => (
            <Field key={item.id} className="min-w-0">
              <FieldLabel className="flex w-full cursor-pointer items-center gap-2 rounded-md px-1.5 py-1.5 font-normal hover:bg-muted">
                {item.initials && (
                  <Avatar className="size-6">
                    <AvatarFallback className="text-[10px]">{item.initials}</AvatarFallback>
                  </Avatar>
                )}
                {item.color && (
                  <span style={{ backgroundColor: item.color }} className="size-2 rounded-full" />
                )}
                <span className="min-w-0 flex-1 truncate">
                  {item.title}
                  {item.caption && (
                    <span className="block truncate text-xs text-muted-foreground">
                      {item.caption}
                    </span>
                  )}
                </span>
                <Checkbox
                  aria-label={item.title}
                  checked={value.includes(item.id)}
                  onCheckedChange={() => onChange(toggleValue(value, item.id))}
                />
              </FieldLabel>
            </Field>
          ))}
        </div>
        {defaults && (
          <div className="mt-1 grid grid-cols-2 border-t pt-1">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onChange(items.map((item) => item.id))}
            >
              Select All
            </Button>
            <Button type="button" variant="ghost" onClick={() => onChange(defaults)}>
              Reset
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
