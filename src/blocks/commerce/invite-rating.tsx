import { useState } from "react";
import { ArrowRight, BookOpen, LayoutGrid } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Rating } from "@/components/reui/rating";
import { IconTile } from "@/components/reui/icon-tile";
import { Button } from "@/components/ui/button";
import { CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { BlockProps } from "@/data/types";
import { BuilderGuide } from "./callout-guide";
import { InvitePanel } from "./invite-panel";
import { ReviewIdentity } from "./review-common";
import { ownerReviews } from "./review-data";

const score = 4.6;
const count = "2600+";
const softwareNotes = new Map([
  [
    "mira",
    "We took the project overview from a sketch to a working view in one afternoon. The team could test it on their phones right away.",
  ],
  [
    "theo",
    "I changed the spacing and type tokens once and saw the same rhythm across the dashboard and the settings pages.",
  ],
  [
    "leon",
    "Our keyboard tests covered the whole signup flow. I’d like to see more long forms with examples of field errors.",
  ],
]);
const examples = ownerReviews.filter((person) => softwareNotes.has(person.id));

function Reviews() {
  const [stars, setStars] = useState("All");
  const matches = examples.filter((person) => stars === "All" || String(person.rating) === stars);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          aria-label={"Read reviews, rated " + score + " out of 5 from " + count + " reviews"}
          className="h-auto max-w-full flex-wrap gap-x-1.5 gap-y-0 rounded-full border-white/10 px-3 py-2 text-white hover:bg-white/10 hover:text-white focus-visible:ring-white/70"
        >
          <Rating
            aria-hidden="true"
            rating={Math.round(score * 2) / 2}
            size="sm"
            className="gap-0"
          />
          <span className="inline-flex items-center gap-1.5">
            {score}
            <ArrowRight className="size-3" aria-hidden="true" />
            From {count} Reviews
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent className="reui-reference max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Builder reviews</DialogTitle>
          <DialogDescription>
            Browse a sample of fictional reviews. The rating and review count are illustrative.
          </DialogDescription>
        </DialogHeader>
        <ToggleGroup
          aria-label="Filter reviews"
          type="single"
          size="sm"
          variant="outline"
          value={stars}
          onValueChange={(value) => setStars(value || "All")}
        >
          {["All", "5", "4"].map((value) => (
            <ToggleGroupItem key={value} value={value}>
              {value === "All" ? "All" : value + " stars"}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <ul aria-live="polite" aria-label="Sample reviews" className="divide-y">
          {matches.map((review) => (
            <li key={review.id} className="space-y-3 py-4 first:pt-0 last:pb-0">
              <ReviewIdentity review={review} showRole verified={false} />
              <p className="text-sm leading-6">{softwareNotes.get(review.id)}</p>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

export default function ReviewRating({ block }: BlockProps) {
  return (
    <InvitePanel
      label={block.name}
      className="rounded-2xl bg-[radial-gradient(ellipse_at_top,#242424,transparent_50%)]"
    >
      <CardContent className="relative flex flex-col items-center gap-6 px-6 py-12 text-center">
        <IconTile aria-hidden="true" variant="soft" className="size-15 bg-white/5 text-white">
          <BrandMark outlined className="size-9" />
        </IconTile>
        <h2 className="text-3xl font-semibold text-balance text-zinc-200 lg:text-4xl">
          Build with Bricklane <span className="block">Ship with Confidence</span>
        </h2>
        <p className="max-w-xl text-white/70">
          Use ready-made components, flexible blocks and AI tools to create polished interfaces
          faster without rebuilding common patterns from scratch.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <BuilderGuide
            label="View Blocks"
            large
            leading={LayoutGrid}
            icon={null}
            className="bg-neutral-200 text-neutral-900 hover:bg-white focus-visible:ring-white/70"
          />
          <BuilderGuide
            label="Read Docs"
            large
            leading={BookOpen}
            className="border-transparent bg-neutral-800 text-white hover:bg-neutral-700 hover:text-white focus-visible:ring-white/70 dark:border-transparent dark:bg-neutral-800 dark:hover:bg-neutral-700"
          />
        </div>
        <Reviews />
      </CardContent>
    </InvitePanel>
  );
}
