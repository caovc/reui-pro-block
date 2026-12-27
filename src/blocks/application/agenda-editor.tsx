// Free ReUI c-combobox-19 user tags, MIT (c) Keenthemes. Adapted to
// controlled local fixtures, initials and the existing Roster sheet portal.
import { useId, useRef, useState, type ReactNode } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { initials } from "./agenda-model";

export function PeoplePicker({
  label,
  items,
  value,
  onChange,
  disabled,
  placeholder,
  avatarChips = false,
}: {
  label: string;
  items: string[];
  value: string[];
  onChange: (people: string[]) => void;
  disabled?: boolean;
  placeholder?: string;
  avatarChips?: boolean;
}) {
  const id = useId();
  const anchor = useComboboxAnchor();
  // Base UI waits for an explicitly null container. Outside an agenda dialog,
  // leave it undefined so the popup can use the nearest portal or document body.
  const [container, setContainer] = useState<HTMLElement>();
  return (
    <Field className="min-w-0 gap-1.5">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Combobox
        multiple
        disabled={disabled}
        items={items}
        value={value}
        onValueChange={(next, details) => {
          // Escape dismisses the picker. If selection already closed it, the
          // combobox would otherwise clear every chip on the same keystroke.
          if (details.reason === "escape-key") {
            details.cancel();
            return;
          }
          onChange(next);
        }}
        onOpenChange={(next) => {
          if (next)
            setContainer(anchor.current?.closest<HTMLElement>('[role="dialog"]') ?? undefined);
        }}
      >
        <ComboboxChips ref={anchor} className="w-full min-w-0">
          <ComboboxValue>
            {(people: string[]) => (
              <>
                {people.map((name) => (
                  <ComboboxChip key={name} showRemove={!disabled}>
                    {avatarChips && (
                      <Avatar aria-hidden="true" className="size-4">
                        <AvatarFallback className="text-[8px]">{initials(name)}</AvatarFallback>
                      </Avatar>
                    )}
                    {name}
                  </ComboboxChip>
                ))}
                <ComboboxChipsInput
                  id={id}
                  aria-label={label}
                  placeholder={value.length && !avatarChips ? "" : (placeholder ?? "Add guests…")}
                />
              </>
            )}
          </ComboboxValue>
        </ComboboxChips>
        <ComboboxContent anchor={anchor} portalContainer={container} className="reui-reference">
          <ComboboxEmpty>No matching names.</ComboboxEmpty>
          <ComboboxList>
            {(name: string) => (
              <ComboboxItem key={name} value={name} aria-label={name}>
                <Avatar className="size-6">
                  <AvatarFallback className="text-xs">{initials(name)}</AvatarFallback>
                </Avatar>
                {name}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  );
}

export function AgendaEditor({
  title,
  description,
  submit,
  children,
  onSave,
  onCancel,
  error,
  actions,
}: {
  title: string;
  description: string;
  submit?: string;
  children: ReactNode;
  onSave?: () => void;
  onCancel: () => void;
  error?: string;
  actions?: ReactNode;
}) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <Sheet
      open
      onOpenChange={(visible) => {
        if (!visible) onCancel();
      }}
    >
      <SheetContent className="reui-reference w-[min(24rem,calc(100%-1rem))]! gap-0 rounded-l-xl sm:max-w-sm!">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle className="truncate pr-6 text-base">{title}</SheetTitle>
          <SheetDescription className="sr-only">{description}</SheetDescription>
        </SheetHeader>
        <form
          className="flex min-h-0 min-w-0 flex-1 flex-col"
          ref={form}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            onSave?.();
            requestAnimationFrame(() =>
              form.current
                ?.querySelector<HTMLElement>('[aria-invalid="true"],[role="alert"]')
                ?.focus(),
            );
          }}
        >
          <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-5 max-[350px]:p-4">
            {children}
            {error && (
              <p role="alert" tabIndex={-1} className="text-sm text-destructive outline-none">
                {error}
              </p>
            )}
          </div>
          <SheetFooter className="flex-row flex-wrap items-center justify-end gap-2 border-t bg-muted/50 px-5 py-3 max-[350px]:px-3">
            {actions}
            <Button variant="outline" type="button" onClick={onCancel}>
              {onSave ? "Cancel" : "Done"}
            </Button>
            {onSave && <Button type="submit">{submit ?? "Save changes"}</Button>}
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
