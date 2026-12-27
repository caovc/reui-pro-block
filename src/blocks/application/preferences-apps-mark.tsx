import {
  AudioLines,
  Blocks,
  BookOpen,
  Bot,
  BrainCircuit,
  CalendarDays,
  ChartNoAxesCombined,
  CirclePlay,
  CloudCog,
  CodeXml,
  CreditCard,
  Database,
  DatabaseZap,
  FileCode2,
  FileText,
  Gamepad2,
  Globe2,
  Layers3,
  Mail,
  MessagesSquare,
  Network,
  Palette,
  PenTool,
  PhoneCall,
  Send,
  Sparkles,
  Video,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { IconTile } from "@/components/reui/icon-tile";
import { cn } from "@/lib/utils";

// Local Lucide symbols describe each service without shipping third-party brand artwork.
const symbols: Record<string, [LucideIcon, string]> = {
  Stripe: [CreditCard, "text-indigo-500"],
  Supabase: [Database, "text-emerald-500"],
  OpenAI: [Bot, "text-foreground"],
  Discord: [Gamepad2, "text-indigo-500"],
  Anthropic: [BrainCircuit, "text-foreground"],
  Resend: [Send, "text-foreground"],
  Neon: [DatabaseZap, "text-emerald-500"],
  PlanetScale: [Globe2, "text-foreground"],
  Redis: [Layers3, "text-rose-500"],
  Slack: [MessagesSquare, "text-fuchsia-600 dark:text-fuchsia-400"],
  Zoom: [Video, "text-blue-500"],
  Loom: [CirclePlay, "text-violet-500"],
  Cursor: [CodeXml, "text-foreground"],
  LearnThis: [BookOpen, "text-sky-500"],
  "Google Calendar": [CalendarDays, "text-blue-500"],
  "Google Meet": [PhoneCall, "text-green-500"],
  n8n: [Workflow, "text-rose-500"],
  Gemini: [Sparkles, "text-blue-500"],
  Claude: [PenTool, "text-orange-500"],
  Spotify: [AudioLines, "text-green-500"],
  Figma: [Palette, "text-fuchsia-500"],
  Gmail: [Mail, "text-red-500"],
  Notion: [FileText, "text-foreground"],
  Mintlify: [FileCode2, "text-emerald-500"],
  Convex: [Network, "text-orange-500"],
  Cloudflare: [CloudCog, "text-amber-500"],
  Mixpanel: [ChartNoAxesCombined, "text-violet-500"],
};

export function AppMark({
  name,
  size = "default",
}: {
  name: string;
  size?: "default" | "large" | "plain";
}) {
  const [Icon, color] = Object.hasOwn(symbols, name)
    ? symbols[name]
    : ([Blocks, "text-muted-foreground"] as const);
  const symbol = (
    <Icon aria-hidden="true" className={cn(size === "default" ? "size-4" : "size-5", color)} />
  );
  if (size === "plain") return symbol;
  return (
    <IconTile variant="elevated" className={cn("bg-muted/60", size === "large" && "size-11")}>
      {symbol}
    </IconTile>
  );
}
