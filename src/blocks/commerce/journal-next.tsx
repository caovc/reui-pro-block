// ReUI free c-breadcrumb-1, c-card-1, c-aspect-ratio-1 and c-separator-1.
// Article title and byline stay above the cover in this reading layout.
import { ArrowUpRight } from "lucide-react";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbLink,
  BreadcrumbItem,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { BlockProps } from "@/data/types";
import { Journal } from "./journal-archive";
import type { Story } from "./journal-data";
import { useJournalLink } from "./journal-links";
import { art } from "./journal-media-data";
import { readNext } from "./journal-model";
import { AboutAuthor, Byline, ReadingBody, StoryMeta, Topics } from "./journal-reader";

function RelatedCard({ story }: { story: Story }) {
  const to = useJournalLink();
  return (
    <a
      {...to(`story/${story.id}`)}
      aria-label={"Read " + story.title}
      className="group rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <Card className="h-full gap-0 py-0 transition-colors group-hover:bg-muted/50">
        <CardContent className="flex h-full flex-col p-5">
          <StoryMeta story={story} />
          <h3 className="mt-2 text-base leading-snug font-semibold tracking-tight">
            {story.title}
          </h3>
          <p className="mt-2 grow text-sm leading-6 text-muted-foreground">{story.excerpt}</p>
          <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium">
            Read article
            <ArrowUpRight className="size-3.5 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5" />
          </span>
        </CardContent>
      </Card>
    </a>
  );
}

export function NextArticle({ story }: { story: Story }) {
  const to = useJournalLink();
  return (
    <div className="px-6 py-10 sm:py-16">
      <article className="mx-auto max-w-3xl">
        <header>
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink {...to("blog")}>Blog</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{story.category}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <h1
            tabIndex={-1}
            className="mt-4 text-4xl leading-tight font-semibold tracking-tight wrap-anywhere outline-none sm:text-5xl"
          >
            {story.title}
          </h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">{story.excerpt}</p>
          <Byline story={story} />
        </header>
        <Card className="mt-5 gap-0 py-0 sm:mt-6">
          <AspectRatio ratio={16 / 10} className="bg-muted">
            <img {...art[story.cover]} className="size-full object-cover" />
          </AspectRatio>
        </Card>
        <p className="my-5 text-lg leading-8 font-medium sm:my-6">{story.summary ?? story.quote}</p>
        <Separator />
        <ReadingBody story={story} />
        <Separator className="mt-6" />
        <Topics story={story} />
        <AboutAuthor story={story} />
        <section className="mt-8" aria-label="Read Next">
          <h2 className="text-xl font-semibold tracking-tight">Read Next</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {readNext(story).map((item) => (
              <RelatedCard story={item} key={item.id} />
            ))}
          </div>
        </section>
      </article>
    </div>
  );
}

export default function ReadNextPost({ block }: BlockProps) {
  return <Journal block={block} reader={NextArticle} />;
}
