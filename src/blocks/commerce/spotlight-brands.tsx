import type { BlockProps } from "@/data/types";
import n8n from "../application/assets/card-extended/n8n.svg";
import paypal from "../application/assets/card-brands/paypal.svg";
import { Wordmark } from "./invite-marks";
import { LaunchActions } from "./launch-actions";
import { LaunchConsole } from "./launch-console";
import { CatalogPill } from "./spotlight-links";
import "./spotlight-tour.css";

function BrandCloud() {
  return (
    <ul
      aria-label="Example platforms"
      className="flex w-full flex-wrap items-center justify-center gap-x-9 gap-y-3 leading-6 tracking-tight"
    >
      <li>
        <Wordmark name="Vercel" className="gap-0 [&>img]:invert-0 dark:[&>img]:invert" />
      </li>
      <li className="inline-flex items-center gap-1 text-lg font-bold">
        <img src={n8n} alt="" width="26" height="22" />
        n8n
      </li>
      <li>
        <Wordmark name="Supabase" className="text-lg [&>img]:brightness-100 [&>img]:invert-0" />
      </li>
      <li className="text-2xl font-extrabold tracking-tighter text-indigo-500">stripe</li>
      <li>
        <Wordmark name="GitHub" />
      </li>
      <li>
        <Wordmark name="OpenAI" className="text-xs font-semibold" />
      </li>
      <li className="text-2xl font-black tracking-tighter italic">bolt</li>
      <li className="inline-flex items-center gap-1 text-lg font-extrabold italic">
        <img src={paypal} alt="" width="20" height="22" />
        <span className="text-blue-900 dark:text-blue-300">
          Pay<span className="text-sky-500">Pal</span>
        </span>
      </li>
    </ul>
  );
}

export default function BrandCloudHero({ block }: BlockProps) {
  return (
    <section aria-label={block.name} className="reui-reference w-full px-4 py-12">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-8">
        <header className="flex flex-col items-center gap-6 text-center">
          <CatalogPill layout="brands" text="Meet 600+ Blocks in Bricklane" />
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl md:text-6xl md:leading-[1.06]">
            Modern shadcn/ui <span className="block text-muted-foreground">made for MCP</span>
          </h1>
          <p className="max-w-2xl text-base text-balance text-muted-foreground">
            A design-led shadcn/ui platform with ready-made blocks, MCP tools, reusable patterns,
            and a curated registry for building polished interfaces faster.
          </p>
          <LaunchActions
            primary="Explore Blocks"
            primaryKind="registry"
            secondary="Choose Plan"
            secondaryKind="plans"
            className="justify-center"
          />
        </header>
        <BrandCloud />
        <div className="spotlight-azure">
          <LaunchConsole view="staffing" interactive />
        </div>
      </div>
    </section>
  );
}
