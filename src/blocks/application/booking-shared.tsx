import type { ReactNode } from "react";
import type { BlockMeta } from "@/data/types";
import "../reference.css";

export function BookingStage({
  block,
  wide = false,
  children,
}: {
  block: BlockMeta;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={block.name}
      className="reui-reference min-h-svh w-full min-w-0 px-10 py-10 text-sm max-[380px]:px-4 max-[350px]:px-3 md:py-20"
    >
      <div className={"mx-auto w-full min-w-0 " + (wide ? "max-w-lg" : "max-w-md")}>{children}</div>
    </section>
  );
}
