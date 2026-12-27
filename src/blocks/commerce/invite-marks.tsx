import { cn } from "@/lib/utils";
import supabase from "../application/assets/card-brands/supabase.svg";
import clerk from "./assets/invite/clerk.svg";
import vercel from "./assets/invite/vercel.svg";
import replit from "./assets/invite/replit.svg";

const marks = {
  Vercel: { icon: vercel, appearance: "font-bold" },
  Replit: { icon: replit, appearance: "font-mono font-semibold lowercase" },
  GitHub: { icon: null, appearance: "font-extrabold" },
  Google: { icon: null, appearance: "font-medium tracking-tight" },
  Supabase: { icon: supabase, appearance: "font-semibold lowercase" },
  OpenAI: { icon: null, appearance: "text-base font-medium" },
  Resend: { icon: null, appearance: "font-bold" },
  Clerk: { icon: clerk, appearance: "font-semibold lowercase" },
};

export type ToolName = keyof typeof marks;

export function Wordmark({ name, className }: { name: ToolName; className?: string }) {
  const { icon, appearance } = marks[name];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 text-xl leading-6 tracking-tight",
        appearance,
        className,
      )}
    >
      {icon && <img alt="" src={icon} width={18} height={18} className="brightness-0 invert" />}
      {name}
    </span>
  );
}
