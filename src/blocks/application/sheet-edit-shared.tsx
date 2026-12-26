import type { ReactNode } from "react";
import { BookOpen, Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "@/components/ui/combobox";
import { useEntryPickerFocus } from "./dialog-variants/workspace-final/free/use-entry-picker-focus";
import type { BlockMeta } from "@/data/types";

export type EditSheetProps = {
  block: BlockMeta;
  onClose: () => void;
  surface?: HTMLDivElement | null;
};

export function QuickTips({
  title,
  tips,
}: {
  title: string;
  tips: { icon?: ReactNode; hint: string; detail: string }[];
}) {
  return (
    <section className="space-y-3 border-t pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-medium">
          <Flag className="size-4 text-muted-foreground" /> Quick Tips
        </h3>
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="secondary" type="button" size="sm">
              View Guide <BookOpen />
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>These examples use local workspace data.</DialogDescription>
            </DialogHeader>
            <dl className="space-y-4 text-sm">
              {tips.map(({ hint, detail }) => (
                <div key={hint} className="space-y-1">
                  <dt className="font-medium">{hint}</dt>
                  <dd className="text-muted-foreground">{detail}</dd>
                </div>
              ))}
            </dl>
          </DialogContent>
        </Dialog>
      </div>
      <ul className="grid gap-2 text-sm text-muted-foreground">
        {tips.map(({ icon, hint }) => (
          <li key={hint} className="flex items-start gap-2">
            <span aria-hidden className="flex h-5 shrink-0 items-center">
              {icon ?? <span className="size-1.5 rounded-full bg-current opacity-60" />}
            </span>
            {hint}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PropertyPicker({
  options,
  placeholder,
  icon,
  id,
  value,
  change,
  portalContainer,
  contentClassName,
}: {
  options: string[];
  placeholder: string;
  icon: ReactNode;
  id: string;
  value: string;
  change: (value: string) => void;
  portalContainer?: HTMLDivElement;
  contentClassName: string;
}) {
  const { triggerRef, actionsRef, onTriggerKeyDown, onOpenChange } = useEntryPickerFocus({
    restoreOnSelection: true,
  });
  return (
    <Combobox
      actionsRef={actionsRef}
      items={options}
      value={value}
      autoHighlight
      onOpenChange={onOpenChange}
      onValueChange={(value) => {
        if (value) change(value);
      }}
    >
      <ComboboxTrigger
        ref={triggerRef}
        id={id}
        onKeyDown={onTriggerKeyDown}
        render={<Button type="button" variant="outline" />}
      >
        {icon} {value}
      </ComboboxTrigger>
      <ComboboxContent portalContainer={portalContainer} className={contentClassName}>
        <ComboboxInput placeholder={placeholder} showTrigger={false} />
        <ComboboxEmpty>No matches.</ComboboxEmpty>
        <ComboboxList>
          {(option) => (
            <ComboboxItem key={option} value={option}>
              {icon}
              {option}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
