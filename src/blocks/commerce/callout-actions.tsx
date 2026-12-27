import { useState, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { ActionDialog } from "./demo-console";

type StartProps = Pick<
  ComponentProps<typeof Button>,
  "variant" | "size" | "children" | "className"
> & {
  prompt?: string;
};

export function StartButton({ prompt, ...props }: StartProps) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        {...props}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(event) => {
          setTarget(event.currentTarget);
          setOpen(true);
        }}
      />
      <ActionDialog open={open} onOpenChange={setOpen} title={prompt} returnTo={target} />
    </>
  );
}

export function StartBuilding() {
  return (
    <StartButton
      size="lg"
      className="rounded-full bg-[#f4f7ff] px-8 text-[#151822] hover:bg-white/90 focus-visible:ring-white/70"
    >
      Start Building
    </StartButton>
  );
}
