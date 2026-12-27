import type { ReactNode } from "react";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { StartButton } from "./callout-actions";
import { BuilderGuide } from "./callout-guide";

export function BuilderActions({ accent, space = false }: { accent?: string; space?: boolean }) {
  return (
    <div className="flex flex-wrap gap-4">
      <StartButton
        prompt="Your next chapter starts here"
        size="lg"
        className={cn(
          "bg-neutral-200 text-neutral-900 hover:bg-white focus-visible:ring-white/70",
          accent,
        )}
      >
        {space ? "Get Started" : "Start Building"}
      </StartButton>
      <BuilderGuide
        label="Read Docs"
        large
        className={cn(
          "border-transparent bg-white/10 text-white hover:bg-white/20 hover:text-white focus-visible:ring-white/70 dark:border-transparent dark:bg-white/10 dark:hover:bg-white/20",
          space && "border-white/10 bg-white/5 dark:border-white/10 dark:bg-white/5",
        )}
      />
    </div>
  );
}

export function BuilderPitch({
  space = false,
  accent,
  children,
}: {
  space?: boolean;
  accent?: string;
  children?: ReactNode;
}) {
  return (
    <div className="invite-pitch relative flex flex-col gap-6">
      <h2 className="text-3xl leading-10 font-semibold text-balance lg:text-4xl">
        Build Modern Apps Faster{" "}
        <span className={space ? undefined : "block max-sm:text-[0.92em] max-sm:tracking-tight"}>
          With Bricklane Blocks
        </span>
      </h2>
      <p className="text-base text-white/70">
        Install components and templates from the Bricklane catalog, then customize them for your
        product.
      </p>
      <BuilderActions space={space} accent={accent} />
      {children && (
        <div className="max-w-md">
          <Separator className="mb-6 bg-white/10" />
          {children}
        </div>
      )}
    </div>
  );
}
