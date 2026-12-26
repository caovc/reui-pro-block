// ReUI c-carousel-5 and c-carousel-11 (MIT, Keenthemes) as in auth-access.
// The slides are original app views composed from local UI, with no preview media.
import { useEffect, useRef, useState } from "react";
import Autoplay from "embla-carousel-autoplay";
import {
  Archive,
  CalendarCheck,
  Check,
  FileText,
  Inbox,
  Pause,
  Play,
  RefreshCw,
  Search,
  Send,
  Shield,
  Star,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { ProgressCircle } from "@/components/reui/progress-circle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import { useMotionPolicy } from "@/components/ui/motion-policy";
import { Progress } from "@/components/ui/progress";
import { demoAvatar } from "@/lib/demo-artwork";
import type { SetupValues } from "./onboarding-model";

type PreviewProps = { values: SetupValues };

function Portrait({ name, photo }: { name: string; photo?: string }) {
  return (
    <Avatar className="size-8 shrink-0">
      <AvatarImage src={photo || demoAvatar(name)} alt="" />
      <AvatarFallback>{name.slice(0, 1)}</AvatarFallback>
    </Avatar>
  );
}

export function InboxPreview({ values }: PreviewProps) {
  const { workspace, name, role, teamSize, avatar } = values;
  const rows = [
    ["Hazel Martin", "Sprint review notes", role, "10:42 AM"],
    ["Drew Chan", "New publishing schedule", "Work", "9:15 AM"],
    ["Ada Davis", "Quarterly forecast", "Business", "Yesterday"],
    ["Mateo Lee", "Updated brand assets", "Design", "Yesterday"],
    ["Nina Park", "October statement", "Finance", "Mon"],
    ["Ellis Rowe", "Build summary", "Launch", "Sun"],
  ];
  return (
    <div className="flex h-full min-w-0 bg-card text-card-foreground">
      <div className="flex w-12 shrink-0 flex-col items-center gap-5 border-r py-3">
        <span
          aria-label="Workspace initial"
          className="mb-1 grid size-7 place-items-center rounded-lg bg-primary text-sm font-semibold uppercase text-primary-foreground"
        >
          {workspace.trim().slice(0, 1) || "B"}
        </span>
        {[Inbox, Star, Send, FileText, Archive, Shield, Trash2].map((Icon, index) => (
          <span
            key={index}
            className={
              "grid size-6 place-items-center rounded-md text-muted-foreground " +
              (index === 0 ? "bg-muted" : "")
            }
          >
            <Icon className="size-4" />
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 border-b px-3 py-3">
          {avatar && <Portrait name={name} photo={avatar} />}
          <span className="truncate font-medium">{name.trim() || "Your inbox"}</span>
          <Badge size="sm" variant="outline">
            4
          </Badge>
          <RefreshCw className="ml-auto size-3.5 shrink-0 text-muted-foreground" />
        </div>
        <div className="mx-3 my-2 flex items-center gap-2 rounded-md border px-2 py-1.5 text-xs text-muted-foreground">
          <Search className="size-3.5" />
          <span className="truncate">{workspace.trim() || "Your workspace"}</span>
        </div>
        <div className="flex items-center gap-2 border-b px-3 py-2 text-xs text-muted-foreground">
          <Badge size="sm" className="rounded-full">
            All
          </Badge>
          <span>{teamSize}</span>
          <span className="truncate">Team inbox</span>
        </div>
        {rows.map(([from, subject, tag, time], index) => (
          <div className="flex min-w-0 gap-2.5 border-b p-4" key={from}>
            <Portrait name={from} />
            <div className="grid min-w-0 flex-1 grid-cols-1 gap-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-xs font-medium">{from}</span>
                {index === 0 && <Star className="size-3 shrink-0 text-amber-500" />}
                <span className="ml-auto whitespace-nowrap text-[10px] text-muted-foreground">
                  {time}
                </span>
              </div>
              <p className="truncate text-xs text-muted-foreground">{subject}</p>
              <div className="mt-1 flex min-w-0 items-center gap-2">
                <Badge variant={index % 2 ? "info-light" : "secondary"} size="sm">
                  {tag}
                </Badge>
                <span className="h-1.5 w-1/3 rounded bg-muted" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Planning({ values }: PreviewProps) {
  const tasks = [
    ...values.goals,
    "Publish a team update",
    "Review the release brief",
    "Plan the next sprint",
  ];
  return (
    <div className="grid h-full min-w-0 content-start gap-5 bg-card p-5 text-card-foreground">
      <p className="flex items-center gap-2 font-medium">
        <CalendarCheck className="size-4" />
        Weekly plan
      </p>
      <Frame variant="ghost" spacing="sm">
        <FramePanel className="flex items-center gap-3">
          <ProgressCircle className="shrink-0" value={68} size={68}>
            <span className="text-sm font-medium">68%</span>
          </ProgressCircle>
          <div className="min-w-0">
            <p className="truncate font-medium">{values.workspace}</p>
            <p className="text-xs text-muted-foreground">This week’s tasks</p>
          </div>
        </FramePanel>
      </Frame>
      {tasks.map((task, index) => (
        <div className="grid min-w-0 gap-2 border-b pb-3" key={task}>
          <p className="truncate text-sm font-medium">{task}</p>
          <Progress value={[85, 70, 55, 48, 35][index % 5]} />
          <div className="flex items-center justify-between">
            <Portrait name={task} />
            <Badge variant="outline" size="sm">
              {index % 2 ? "Review" : "In progress"}
            </Badge>
          </div>
        </div>
      ))}
    </div>
  );
}

function Team({ values }: PreviewProps) {
  const members = [
    [values.name, values.role],
    ["Ari Gibson", "Designer"],
    ["Lea Meyer", "Product Manager"],
    ["Theo King", "Developer"],
    ["Rosa Wells", "Writer"],
    ["Jordan Lee", "Executive"],
    ["Kim Evans", "Developer"],
  ];
  return (
    <div className="grid h-full min-w-0 content-start bg-card p-6 text-card-foreground">
      <h3 className="truncate text-lg font-semibold">{values.workspace}</h3>
      <p className="mb-4 text-sm text-muted-foreground">Team directory · {values.teamSize}</p>
      {members.map(([name, role], index) => (
        <div className="flex min-w-0 items-center gap-3 border-t py-4" key={index}>
          <Portrait name={name} photo={index === 0 ? values.avatar : undefined} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{name}</p>
            <p className="truncate text-xs text-muted-foreground">{role}</p>
          </div>
          <Check className="size-4 text-emerald-500" />
        </div>
      ))}
    </div>
  );
}

const screens = [InboxPreview, Planning, Team];
const titles = ["Inbox", "Planning", "People"];

export function ScreenCarousel({ values }: PreviewProps) {
  const [api, setApi] = useState<CarouselApi>();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const manual = useRef(false);
  const reduced = useMotionPolicy();
  const [autoplay] = useState(() =>
    Autoplay({ delay: 5600, playOnInit: false, stopOnInteraction: true }),
  );
  useEffect(() => {
    if (!api) return;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const selected = () => setActive(api.selectedScrollSnap());
    const play = () => setPlaying(true);
    const stop = () => setPlaying(false);
    const synchronize = () => {
      if (manual.current || document.hidden || reduced || preference.matches) autoplay.stop();
      else autoplay.play();
    };
    api
      .on("select", selected)
      .on("reInit", selected)
      .on("autoplay:play", play)
      .on("autoplay:stop", stop);
    preference.addEventListener("change", synchronize);
    document.addEventListener("visibilitychange", synchronize);
    synchronize();
    return () => {
      api
        .off("select", selected)
        .off("reInit", selected)
        .off("autoplay:play", play)
        .off("autoplay:stop", stop);
      preference.removeEventListener("change", synchronize);
      document.removeEventListener("visibilitychange", synchronize);
      autoplay.stop();
    };
  }, [api, autoplay, reduced]);
  function pause() {
    manual.current = true;
    autoplay.stop();
  }
  return (
    <div className="relative mx-auto w-[85%] min-w-0 max-w-[28rem] lg:mr-12">
      {[2, 1].map((layer) => {
        const Screen = screens[(active + layer) % screens.length];
        return (
          <div
            key={layer}
            aria-hidden
            className={
              "absolute overflow-hidden rounded-xl border bg-card shadow-lg transition-transform motion-reduce:transition-none " +
              (layer === 1
                ? "inset-y-4 left-[6%] w-full rotate-2 opacity-75"
                : "inset-y-8 left-[12%] w-full rotate-[4deg] opacity-50")
            }
          >
            <Screen values={values} />
          </div>
        );
      })}
      <Carousel
        setApi={setApi}
        opts={{ loop: true, align: "start" }}
        plugins={[autoplay]}
        aria-label="Workspace previews"
        className="min-w-0 overflow-hidden rounded-xl border bg-card shadow-2xl"
      >
        <div onFocusCapture={pause} onPointerDown={pause}>
          <CarouselContent className="ml-0">
            {screens.map((Screen, index) => (
              <CarouselItem
                className="h-[21rem] min-w-0 overflow-hidden pl-0 sm:h-[30rem] lg:h-[clamp(32rem,75svh,47rem)]"
                key={titles[index]}
                aria-hidden={active !== index}
                aria-label={titles[index]}
              >
                <Screen values={values} />
              </CarouselItem>
            ))}
          </CarouselContent>
        </div>
        <div className="flex items-center justify-center gap-1 border-t bg-card p-2">
          {titles.map((title, index) => (
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              key={title}
              aria-label={"Show " + title}
              aria-pressed={index === active}
              onClick={() => {
                pause();
                api?.scrollTo(index);
              }}
            >
              <span
                className={
                  index === active
                    ? "h-2 w-5 rounded-full bg-primary"
                    : "size-2 rounded-full bg-muted-foreground/40"
                }
              />
            </Button>
          ))}
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={playing ? "Pause previews" : "Play previews"}
            onClick={() => {
              if (playing) pause();
              else {
                manual.current = false;
                autoplay.play();
              }
            }}
          >
            {playing ? <Pause /> : <Play />}
          </Button>
        </div>
      </Carousel>
    </div>
  );
}
