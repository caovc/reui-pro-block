import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { useMotionPolicy } from "@/components/ui/motion-policy";
import { cn } from "@/lib/utils";
import "../reference.css";
import "./invite-effects.css";

export function Grain() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-[radial-gradient(currentColor_0.5px,transparent_0.65px)] bg-size-[3px_3px] opacity-15"
    />
  );
}

export function InvitePanel({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const reduced = useMotionPolicy();
  return (
    <section
      aria-label={label}
      data-static={reduced || undefined}
      className="reui-reference w-full px-5.5 py-12"
    >
      <div className="invite-panel mx-auto w-full max-w-7xl">
        <Card
          className={cn(
            "dark relative isolate gap-0 bg-neutral-950 p-0 text-white shadow-2xl ring-0",
            className,
          )}
        >
          <Grain />
          {children}
        </Card>
      </div>
    </section>
  );
}
