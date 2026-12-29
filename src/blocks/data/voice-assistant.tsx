/** ReUI c-sidebar-4 with ReuiSidebar's responsive Sheet and floating panel.
 * MIT, Keenthemes. See ../../components/reui/REUI-LICENSE.txt.
 */
import { useEffect, useState, type CSSProperties } from "react";
import { Sparkles } from "lucide-react";
import { ReuiSidebar } from "@/components/reui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SidebarInset, SidebarProvider, useSidebar } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockProps } from "@/data/types";
import { meetingTime, type Meeting } from "./voice-calendar";
import { VoiceComposer } from "./voice-composer";
import { useVoiceController } from "./voice-controller";
import { VoiceHeader } from "./voice-tools";
import { VoiceTranscript } from "./voice-transcript";

function Calendar({ schedule }: { schedule: Meeting[] }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1 text-sm font-normal text-muted-foreground"
        >
          Calendar
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label="Local calendar"
        className="max-h-[75dvh] w-[min(20rem,calc(100vw-1.5rem))] overflow-auto p-4"
      >
        <h2 className="font-semibold">Local calendar</h2>
        <p className="text-xs text-muted-foreground">
          Changes stay in this preview. No guests are contacted.
        </p>
        {(["Thursday", "Friday"] as const).map((day) => {
          const entries = schedule.filter((meeting) => meeting.day === day);
          return entries.length ? (
            <section key={day} aria-label={day}>
              <h3 className="mb-1 font-medium">{day}</h3>
              <ul className="divide-y">
                {entries.map((meeting) => (
                  <li key={meeting.id} className="flex justify-between gap-2 py-1.5 text-xs">
                    {meeting.title}
                    <span className="shrink-0 text-muted-foreground tabular-nums">
                      {meetingTime(meeting).replace("Friday, ", "")}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null;
        })}
      </PopoverContent>
    </Popover>
  );
}

function CalendarBackdrop() {
  const lengths = [
    [160, 96, 64],
    [224, 80, 48],
    [128, 64, 40],
    [192, 64, 40],
    [176, 96, 56],
    [144, 72, 48],
    [208, 112, 40],
  ];
  return (
    <div
      aria-hidden="true"
      className="flex min-h-0 flex-1 flex-col gap-8 overflow-hidden p-6 [&_[data-slot=skeleton]]:animate-none"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <Skeleton className="h-6 w-44 max-w-full" />
          <Skeleton className="h-3.5 w-64 max-w-full" />
        </div>
        <Skeleton className="h-8 w-24 shrink-0" />
      </div>
      <div className="grid grid-cols-3 gap-4">
        {[1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-24" />
        ))}
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-3 w-28" />
        {Array.from({ length: 26 }, (_, index) => (
          <div key={index} className="flex items-center gap-4">
            <Skeleton className="size-8 shrink-0 rounded-full" />
            {lengths[index % lengths.length].map((width, column) => (
              <Skeleton key={column} className="h-3.5 min-w-0" style={{ width }} />
            ))}
            <Skeleton className="ms-auto h-6 w-14 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

function AssistantScene({
  title,
  setDesktop,
}: {
  title: string;
  setDesktop: (open: boolean) => void;
}) {
  const chat = useVoiceController();
  const [wide, setWide] = useState(false);
  const { isMobile, open, openMobile, setOpenMobile, triggerRef } = useSidebar();
  const visible = isMobile ? openMobile : open;
  const { interrupt } = chat;

  // The free Sidebar starts its mobile Sheet closed. Open it at this route's
  // initial mobile mount and when crossing back from the desktop panel.
  useEffect(() => {
    if (!isMobile) return;
    const frame = requestAnimationFrame(() => setOpenMobile(true));
    return () => cancelAnimationFrame(frame);
  }, [isMobile, setOpenMobile]);
  useEffect(() => {
    if (visible) return;
    const frame = requestAnimationFrame(interrupt);
    return () => cancelAnimationFrame(frame);
  }, [visible, interrupt]);
  function toggle() {
    if (visible) interrupt();
    if (isMobile) setOpenMobile(!openMobile);
    else {
      setDesktop(!open);
      if (open) triggerRef.current?.focus();
    }
  }

  const panelWidth = wide ? "min(40rem,calc(100vw - 15rem))" : "28rem";
  return (
    <>
      <SidebarInset className="min-w-0 overflow-hidden bg-background">
        <h1 className="sr-only">{title}</h1>
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 px-4 text-sm md:px-6">
          <div className="flex min-w-0 items-center gap-1">
            <span className="truncate font-medium">Bricklane</span>
            <span
              aria-hidden="true"
              className="size-1 shrink-0 rounded-full bg-muted-foreground/40"
            />
            <Calendar schedule={chat.state.schedule} />
          </div>
          <div className="flex shrink-0 items-center gap-2 md:gap-3">
            <Button
              ref={triggerRef}
              variant="secondary"
              size="sm"
              aria-pressed={visible}
              onClick={toggle}
              className="gap-1.5 text-xs"
            >
              <Sparkles aria-hidden="true" />
              Assistant
            </Button>
            <Avatar className="size-7 border">
              <AvatarFallback className="text-[10px]">NV</AvatarFallback>
            </Avatar>
          </div>
        </header>
        <CalendarBackdrop />
      </SidebarInset>
      {(isMobile || open) && (
        <ReuiSidebar
          width={wide ? 640 : 448}
          variant="floating"
          side="right"
          collapsible="offcanvas"
          style={{ "--sidebar-width": panelWidth, "--sidebar-gap": panelWidth } as CSSProperties}
          className="absolute h-full [&_[data-slot=sidebar-inner]]:bg-background"
          mobileClassName="reui-reference gap-0 bg-sidebar data-[side=right]:min-w-[min(18rem,100vw)]"
          mobileTitle="Voice assistant"
          mobileDescription="Try a local calendar assistant with sample transcripts. No microphone or live calendar is connected."
          mobileShowCloseButton={false}
          header={
            <VoiceHeader
              chat={chat}
              wide={wide}
              widen={() => setWide((value) => !value)}
              hide={toggle}
            />
          }
          footer={<VoiceComposer chat={chat} />}
        >
          <VoiceTranscript chat={chat} />
        </ReuiSidebar>
      )}
    </>
  );
}

export default function VoiceAssistant({ block }: BlockProps) {
  const [open, setOpen] = useState(true);
  return (
    <TooltipProvider>
      <SidebarProvider
        open={open}
        onOpenChange={setOpen}
        keyboardShortcut={false}
        className="reui-reference relative h-svh min-h-0 w-full overflow-hidden bg-background"
      >
        <AssistantScene title={block.name} setDesktop={setOpen} />
      </SidebarProvider>
    </TooltipProvider>
  );
}
