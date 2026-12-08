import { useRef, useState, type MouseEvent } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Copy,
  CreditCard,
  FileSpreadsheet,
  Info,
  LifeBuoy,
  Link,
  Lock,
  Puzzle,
  Rocket,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { Frame } from "@/components/reui/frame";
import { IconTile } from "@/components/reui/icon-tile";
import { Alert, AlertDescription } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import { Scrollspy } from "@/components/reui/scrollspy";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { SheetTitle } from "@/components/ui/sheet";
import { demoAvatar } from "@/lib/demo-artwork";
import { Button, ReferenceSheet } from "./shared";
import { Button as ReuiButton } from "./free/drive-button";
import { pulseArticleHref } from "./pulse-knowledge-location";
import { knowledgeCategories, type KnowledgeArticle } from "./pulse-knowledge-data";

const categoryIcons = {
  billing: CreditCard,
  technical: Wrench,
  onboarding: Rocket,
  account: LifeBuoy,
  security: ShieldCheck,
  integrations: Puzzle,
};

function KnowledgeArticleActions({ article }: { article: KnowledgeArticle }) {
  const [status, setStatus] = useState("");
  async function copy(text: string, confirmation: string) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(confirmation);
    } catch {
      setStatus("Clipboard is unavailable in this browser");
    }
  }

  return (
    <>
      <span role="status" className="ct-kb-copy-status">
        {status}
      </span>
      <ReuiButton
        variant="outline"
        onClick={() => copy(pulseArticleHref(article.id), "Article link copied")}
      >
        <Link /> Copy link
      </ReuiButton>
      <ReuiButton
        onClick={() =>
          copy(
            [
              article.title,
              article.summary,
              ...article.sections.flatMap(([title, body]) => [title, body]),
            ].join("\n\n"),
            "Article text copied",
          )
        }
      >
        <Copy /> Copy article text
      </ReuiButton>
    </>
  );
}

export function PulseKnowledgeBase({
  query,
  articleId,
  setArticleId,
}: {
  query: string;
  articleId: string;
  setArticleId: (id: string) => void;
}) {
  const scrollRef = useRef<HTMLElement | null>(null);
  const articleList = useRef<HTMLElement>(null);
  const lastOpenedArticleId = useRef("");
  const category = knowledgeCategories.find((group) =>
    group.articles.some((a) => a.id === articleId),
  );
  const article: KnowledgeArticle | undefined = category?.articles.find((a) => a.id === articleId);
  const breadcrumb = category ? `Knowledge base / ${category.title}` : "Knowledge base";
  const searchTerm = query.trim().toLowerCase();
  const categories = knowledgeCategories
    .map((group) => ({
      ...group,
      articles: group.articles.filter((a) =>
        `${group.title} ${a.title} ${a.summary}`.toLowerCase().includes(searchTerm),
      ),
    }))
    .filter((group) => group.articles.length);
  const resultCount = categories.reduce((count, group) => count + group.articles.length, 0);
  const resultMessage = resultCount
    ? `${resultCount} ${resultCount === 1 ? "article" : "articles"} found.`
    : "No articles match your search.";

  function openArticle(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    ) {
      return;
    }
    event.preventDefault();
    setArticleId(id);
  }

  function restoreArticleFocus(event: Event) {
    const list = articleList.current;
    const target =
      list?.querySelector<HTMLAnchorElement>(
        `[data-article-id="${CSS.escape(lastOpenedArticleId.current)}"]`,
      ) ??
      list
        ?.closest("main")
        ?.querySelector<HTMLInputElement>('input[aria-label="Search knowledge articles"]');
    if (!target?.isConnected) return;
    target.focus();
    if (target.ownerDocument.activeElement === target) event.preventDefault();
  }

  return (
    <>
      <div className="ct-heading ct-kb-heading">
        <p>Guides agents read while working a ticket.</p>
      </div>
      <section ref={articleList} className="ct-kb-grid" aria-label="Article categories">
        {categories.map((group) => {
          const Icon = categoryIcons[group.icon as keyof typeof categoryIcons];
          return (
            <Frame key={group.title} className="ct-kb-category" dense>
              <div className="ct-kb-category-head">
                <IconTile variant="solid" style={{ background: group.color }}>
                  <Icon />
                </IconTile>
                <h2>{group.title}</h2>
                <p>{group.description}</p>
              </div>
              <nav className="ct-kb-links" aria-label={`${group.title} guides`}>
                {group.articles.map((a) => (
                  <Button
                    key={a.id}
                    variant="ghost"
                    className="h-auto rounded-none px-5 text-[13px] font-normal"
                    asChild
                  >
                    <a
                      data-article-id={a.id}
                      href={pulseArticleHref(a.id)}
                      onClick={(event) => openArticle(event, a.id)}
                    >
                      <span>{a.title}</span>
                      <ArrowUpRight aria-hidden="true" />
                    </a>
                  </Button>
                ))}
              </nav>
            </Frame>
          );
        })}
        <p role="status" className={resultCount ? "sr-only" : "ct-muted col-span-full py-8"}>
          {resultMessage}
        </p>
      </section>
      <ReferenceSheet
        title={breadcrumb}
        header={
          <SheetTitle className="ct-kb-breadcrumb" aria-label={breadcrumb}>
            <BookOpen size={14} aria-hidden="true" />
            <span>
              Knowledge base<span className="px-1 text-muted-foreground/60">/</span>
              <wbr />
              <span className="text-foreground">{category?.title}</span>
            </span>
          </SheetTitle>
        }
        open={!!article}
        onClose={() => setArticleId("")}
        onCloseAutoFocus={restoreArticleFocus}
        width={544}
        footer={article && <KnowledgeArticleActions key={article.id} article={article} />}
      >
        {article && (
          <article
            className="ct-kb-article"
            ref={(node) => {
              scrollRef.current = node?.parentElement ?? null;
              if (node) lastOpenedArticleId.current = article.id;
            }}
          >
            <header className="ct-kb-article-heading">
              <h2>{article.title}</h2>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="warning-light">
                  <Lock aria-hidden="true" /> Internal only
                </Badge>
                <Badge variant="success-light">
                  <BadgeCheck aria-hidden="true" /> Verified
                </Badge>
              </div>
              <div className="ct-kb-author">
                <Avatar className="size-5" aria-hidden="true">
                  <AvatarImage src={demoAvatar("Priya Patel")} alt="" />
                  <AvatarFallback>P</AvatarFallback>
                </Avatar>
                <span>Priya Patel</span>
                <span aria-hidden="true">·</span>
                <span>Updated 4 days ago</span>
              </div>
            </header>
            <p className="ct-kb-summary">{article.summary}</p>
            <nav aria-label="In this article" className="ct-kb-toc">
              <h3>IN THIS ARTICLE</h3>
              <Scrollspy targetRef={scrollRef} history={false} offset={16}>
                {article.sections.map(([heading], i) => (
                  <button key={heading} data-scrollspy-anchor={`article-section-${i}`}>
                    {heading}
                  </button>
                ))}
              </Scrollspy>
            </nav>
            {article.sections.map(([heading, body], i) => (
              <section id={`article-section-${i}`} key={heading}>
                <h3>{heading}</h3>
                <p>{body}</p>
                {i === 1 && (
                  <Alert variant="info" className="mt-4">
                    <Info />
                    <AlertDescription>
                      Keep the ticket owner informed and record the outcome before closing the
                      request.
                    </AlertDescription>
                  </Alert>
                )}
              </section>
            ))}
            {article.attachment && (
              <section>
                <h3>ATTACHMENTS</h3>
                <Button
                  variant="outline"
                  className="ct-kb-attachment"
                  onClick={() => {
                    const link = document.createElement("a");
                    link.href = URL.createObjectURL(
                      new Blob(
                        [
                          "Amount,Approver\nUp to 100,Ticket owner\n100 to 1000,Billing lead\nOver 1000,Finance administrator\n",
                        ],
                        { type: "text/csv;charset=utf-8" },
                      ),
                    );
                    link.download = "bricklane-refund-approval-matrix.csv";
                    link.click();
                    URL.revokeObjectURL(link.href);
                  }}
                >
                  <FileSpreadsheet />
                  <span>
                    {article.attachment}
                    <small>CSV · Demo policy</small>
                  </span>
                </Button>
              </section>
            )}
          </article>
        )}
      </ReferenceSheet>
    </>
  );
}
