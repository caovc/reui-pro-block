import {
  ArrowRight,
  BookOpen,
  ChartNoAxesCombined,
  Mail,
  ShoppingBag,
  type LucideIcon,
} from "lucide-react";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StartButton } from "./callout-actions";

const examples = [
  {
    category: "Marketing",
    name: "Newsletter CTA",
    icon: Mail,
    description: "Pair a short signup form with a weekly reading time and a group of subscribers.",
  },
  {
    category: "App",
    name: "Worklog Timesheet",
    icon: ChartNoAxesCombined,
    description: "Review weekly hours by person, filter billable entries and export a report.",
  },
  {
    category: "Store",
    name: "Shopping Cart",
    icon: ShoppingBag,
    description: "Change quantities, review your subtotal and choose which items to keep.",
  },
];

function BlockShelf() {
  return (
    <Tabs defaultValue={examples[0].category}>
      <TabsList className="w-full" aria-label="Block categories">
        {examples.map(({ category }) => (
          <TabsTrigger key={category} value={category}>
            {category}
          </TabsTrigger>
        ))}
      </TabsList>
      {examples.map(({ category, name, icon: Icon, description }) => (
        <TabsContent key={category} value={category}>
          <Item className="flex-nowrap" variant="outline">
            <ItemMedia>
              <IconTile variant="elevated" size="sm">
                <Icon aria-hidden="true" />
              </IconTile>
            </ItemMedia>
            <ItemContent>
              <ItemTitle className="line-clamp-none">{name}</ItemTitle>
              <ItemDescription className="line-clamp-none">{description}</ItemDescription>
            </ItemContent>
          </Item>
          <StartButton prompt={name} className="mt-4 w-full">
            Start with this block
            <ArrowRight data-icon="inline-end" aria-hidden="true" />
          </StartButton>
        </TabsContent>
      ))}
    </Tabs>
  );
}

function SetupNotes() {
  return (
    <>
      <ol className="list-decimal space-y-3 ps-5 leading-6">
        <li>Pick a block in the catalog. Check the layout on a phone and a desktop.</li>
        <li>Choose the Base UI or Radix version that matches your app.</li>
        <li>
          Download the project, install its dependencies and run{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">npm run dev</code>.
        </li>
        <li>Replace the sample content and connect form submissions to your own service.</li>
      </ol>
      <StartButton>
        Get Started
        <ArrowRight data-icon="inline-end" aria-hidden="true" />
      </StartButton>
    </>
  );
}

export function BuilderGuide({
  label,
  large = false,
  className,
  icon: Icon = ArrowRight,
  leading: Leading = label === "Read The Docs" ? BookOpen : undefined,
}: {
  icon?: LucideIcon | null;
  leading?: LucideIcon;
  label: "View Blocks" | "Browse Blocks" | "Read The Docs" | "View Documentation" | "Read Docs";
  large?: boolean;
  className?: string;
}) {
  const browse = label === "Browse Blocks" || label === "View Blocks";
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant={browse ? "default" : "outline"}
          className={className}
          size={large ? "lg" : "default"}
        >
          {Leading && <Leading data-icon="inline-start" aria-hidden="true" />}
          {label}
          {browse && Icon && <Icon data-icon="inline-end" aria-hidden="true" />}
        </Button>
      </DialogTrigger>
      <DialogContent className="reui-reference max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{browse ? "Browse Blocks" : "Bricklane Documentation"}</DialogTitle>
          <DialogDescription>
            {browse
              ? "Choose a category to explore an example."
              : "Run a block in your own project."}
          </DialogDescription>
        </DialogHeader>
        {browse ? <BlockShelf /> : <SetupNotes />}
      </DialogContent>
    </Dialog>
  );
}
