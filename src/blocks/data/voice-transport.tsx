/** ReUI Slider + InputGroup controls with a local elapsed clock.
 * No microphone, speech service, media URL or audio buffer is used.
 */
import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupButton } from "@/components/ui/input-group";
import { Slider } from "@/components/ui/slider";
import { ComparisonTip } from "./ai-chat-comparison-actions";
import { durationText } from "./voice-calendar";
import type { VoiceController } from "./voice-controller";

export function VoiceRecording({ chat, started }: { chat: VoiceController; started: number }) {
  const [seconds, setSeconds] = useState(0);
  const stop = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    stop.current?.focus();
    const clock = window.setInterval(
      () => setSeconds(Math.floor((Date.now() - started) / 1000)),
      250,
    );
    return () => window.clearInterval(clock);
  }, [started]);
  const { cancel } = chat;
  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      cancel();
    }
    // Cancel the take before the mobile Sheet handles Escape.
    window.addEventListener("keydown", escape, true);
    return () => window.removeEventListener("keydown", escape, true);
  }, [cancel]);
  return (
    <InputGroup className="h-10 min-w-0 flex-nowrap ps-2.5">
      <span role="status" className="flex items-center gap-1.5 text-sm font-medium">
        <span className="size-2 rounded-full bg-destructive" />
        Recording
        <span className="sr-only"> a simulated voice note without using a microphone</span>
      </span>
      <span
        role="timer"
        aria-label="Recording time"
        className="ms-2 text-sm text-muted-foreground tabular-nums"
      >
        {durationText(seconds)}
      </span>
      <InputGroupAddon align="inline-end" className="ms-auto gap-1">
        <InputGroupButton onClick={cancel}>Cancel</InputGroupButton>
        <InputGroupButton ref={stop} variant="default" onClick={chat.finish}>
          Stop
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}

export function VoiceTransport({
  chat,
  id,
  duration,
}: {
  chat: VoiceController;
  id: string;
  duration: number;
}) {
  const [position, setPosition] = useState(0);
  const { playing, setPlaying, capturing } = chat;
  const active = playing === id;
  useEffect(() => {
    if (!active) return;
    const timeout = window.setTimeout(() => {
      const next = position + 1;
      if (next >= duration) {
        setPlaying((current) => (current === id ? null : current));
        setPosition(0);
      } else setPosition(next);
    }, 1000);
    return () => window.clearTimeout(timeout);
  }, [active, id, duration, position, setPlaying]);

  const label = active ? "Pause voice note" : "Play voice note";
  return (
    <div role="group" aria-label="Voice note" className="flex w-full min-w-0 items-center gap-3">
      <ComparisonTip label={label + " · Simulated playback"}>
        <Button
          size="icon-sm"
          disabled={capturing}
          aria-label={label}
          className="size-6.5 rounded-full"
          onClick={() => {
            if (position === duration) setPosition(0);
            setPlaying(active ? null : id);
          }}
        >
          {active ? <Pause /> : <Play />}
        </Button>
      </ComparisonTip>
      <Slider
        aria-label="Voice note position"
        aria-valuetext={durationText(position) + " of " + durationText(duration)}
        min={0}
        max={duration}
        step={1}
        value={[position]}
        onValueChange={([next]) => {
          setPosition(next);
          if (active && next === duration) setPlaying(null);
        }}
        className="min-w-0 flex-1 [&_[data-slot=slider-track]]:bg-foreground/10"
      />
      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
        {durationText(active || position > 0 ? position : duration)}
      </span>
    </div>
  );
}
