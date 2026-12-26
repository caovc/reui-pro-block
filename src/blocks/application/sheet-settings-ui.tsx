// Controlled adaptations of free ReUI c-scroll-area-1 and c-tooltip-1.
import { Info } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";

export type SettingsSheetProps = {
  block: BlockMeta;
  onClose: () => void;
  surface?: HTMLDivElement | null;
};

export function SettingsHint({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          aria-label={label + " hint"}
          size="icon-xs"
          variant="ghost"
          className="size-5 text-muted-foreground"
        >
          <Info className="size-3.5" />
        </Button>
      </TooltipTrigger>
      <TooltipContent className="max-w-[min(16rem,calc(100vw-2rem))]" sideOffset={5}>
        {children}
      </TooltipContent>
    </Tooltip>
  );
}

export function SettingsForm({
  children,
  submit,
  reset,
  label,
}: {
  children: ReactNode;
  submit: (event: FormEvent<HTMLFormElement>) => void;
  reset: () => void;
  label: string;
}) {
  return (
    <form noValidate onSubmit={submit} className="flex min-h-0 min-w-0 flex-1 flex-col">
      <TooltipProvider>
        <ScrollArea className="min-h-0 min-w-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:block!">
          <div className="grid min-w-0 grid-cols-1 gap-6 p-4 text-sm sm:p-5">{children}</div>
        </ScrollArea>
      </TooltipProvider>
      <footer className="grid shrink-0 grid-cols-2 gap-3 border-t bg-muted/50 p-4 sm:px-5">
        <Button variant="outline" type="button" onClick={reset}>
          Reset
        </Button>
        <Button type="submit">{label}</Button>
      </footer>
    </form>
  );
}
