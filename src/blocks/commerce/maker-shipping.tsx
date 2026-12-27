// Adapted from the official free ReUI c-carousel-4 and c-carousel-5 patterns.
// MIT (c) Keenthemes. Embla owns dragging, snap points and autoplay.
import { useEffect, useState } from "react";
import Autoplay from "embla-carousel-autoplay";
import { Check, Maximize2, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import { useMotionPolicy } from "@/components/ui/motion-policy";
import { LaunchZoom } from "./launch-console";
import { BrandGlyph, RegistryActions } from "./maker-shared";
import { products } from "./maker-products";
import { ProductShell } from "./maker-shells";
import clerk from "./assets/invite/clerk.svg";
import n8n from "../application/assets/card-extended/n8n.svg";
import supabase from "../application/assets/card-brands/supabase.svg";
import "../reference.css";

const features = [
  "Live registry",
  "MCP access",
  "Agent skills",
  "Exact installs",
  "Typed props",
  "Shadcn compatible",
];

function ProductRail() {
  const [api, setApi] = useState<CarouselApi>();
  const [slide, setSlide] = useState(0);
  const [autoplay] = useState(() =>
    Autoplay({
      delay: 4000,
      playOnInit: false,
      stopOnInteraction: true,
      stopOnFocusIn: false,
    }),
  );
  const reduce = useMotionPolicy();
  const [motion, setMotion] = useState(false);
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [manual, setManual] = useState(false);
  const playing = motion && !reduce && !hover && !focused && !dialog && !manual;

  useEffect(() => {
    const policy = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setMotion(!policy.matches);
    sync();
    policy.addEventListener("change", sync);
    return () => policy.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!api) return;
    const index = () => setSlide(api.selectedScrollSnap());
    const play = () => {
      if (playing) autoplay.play();
      else autoplay.stop();
    };
    index();
    play();
    api.on("select", index).on("reInit", index).on("reInit", play).on("pointerUp", play);
    return () => {
      api.off("select", index).off("reInit", index).off("reInit", play).off("pointerUp", play);
      autoplay.stop();
    };
  }, [api, autoplay, playing]);

  return (
    <Carousel
      aria-label="Application examples"
      tabIndex={0}
      setApi={setApi}
      opts={{ align: "start", loop: true, duration: reduce || !motion ? 0 : 25 }}
      plugins={[autoplay]}
      data-slide={slide + 1}
      data-rotating={playing}
      className="min-w-0 rounded-2xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      <CarouselContent className="-ml-5">
        {products.map((product, index) => (
          <CarouselItem
            key={product.name}
            aria-label={product.name + ", " + (index + 1) + " of " + products.length}
            className="group relative basis-[17.25rem] pl-5 sm:basis-[25.25rem]"
          >
            <div aria-hidden="true">
              <ProductShell product={product} />
            </div>
            <LaunchZoom
              view={
                index === 0
                  ? "overview"
                  : index === 1
                    ? "analytics"
                    : index === 2
                      ? "people"
                      : index === 3
                        ? "staffing"
                        : "components"
              }
              onOpenChange={setDialog}
              trigger={
                <Button
                  tabIndex={slide === index ? 0 : -1}
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={"Open " + product.name + " demo"}
                  className="absolute end-2 top-2 rounded-full bg-background/90 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                >
                  <Maximize2 />
                </Button>
              }
            />
          </CarouselItem>
        ))}
      </CarouselContent>
      {motion && !reduce && (
        <Button
          type="button"
          size="icon-sm"
          variant="outline"
          aria-label={manual ? "Play application carousel" : "Pause application carousel"}
          className="absolute end-2 bottom-2 rounded-full bg-background/95 shadow-sm"
          onClick={() => setManual(!manual)}
        >
          {manual ? <Play /> : <Pause />}
        </Button>
      )}
    </Carousel>
  );
}

export default function ShippingHero() {
  return (
    <section
      aria-labelledby="shipping-title"
      className="reui-reference mx-auto grid min-h-svh w-full max-w-[83rem] grid-cols-1 content-center items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-24"
    >
      <div className="flex min-w-0 flex-col gap-6">
        <h1 id="shipping-title" className="text-4xl font-semibold tracking-tight">
          Ship Faster
        </h1>
        <p className="max-w-md text-base leading-6 text-muted-foreground">
          Ready-made components to build and launch your next product faster.
        </p>
        <div className="space-y-3">
          <h2 className="text-sm text-muted-foreground">Built to ship</h2>
          <ul className="grid gap-3 text-sm">
            {features.map((title) => (
              <li key={title} className="flex items-center gap-2">
                <Check aria-hidden="true" className="size-4 text-emerald-500" />
                {title}
              </li>
            ))}
          </ul>
        </div>
        <div className="max-w-xs space-y-2.5 border-b border-dashed pb-6">
          <h2 className="text-sm text-muted-foreground">Connect your stack</h2>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-lg font-bold tracking-tight">
            <span className="inline-flex items-center gap-1 text-2xl leading-6 font-semibold">
              <BrandGlyph src={clerk} className="size-[22px] text-violet-500" />
              clerk
            </span>
            <span className="inline-flex items-center gap-1">
              <BrandGlyph src={n8n} className="h-6 w-10 text-rose-500" />
              n8n
            </span>
            <span className="inline-flex items-center gap-1">
              <BrandGlyph src={supabase} className="size-[22px] text-emerald-500" />
              supabase
            </span>
          </div>
        </div>
        <RegistryActions large />
      </div>
      <ProductRail />
    </section>
  );
}
