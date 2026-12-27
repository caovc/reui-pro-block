import { useEffect, useRef } from "react";
import { useMotionPolicy } from "@/components/ui/motion-policy";
import { cn } from "@/lib/utils";
import { projectPlanet, type PlanetView } from "./callout-planet";
import { createSphere } from "./callout-webgl";

type GlobeProps = {
  kind: PlanetView["kind"];
  texture: string;
  /** Centre coordinates in degrees east and north. */
  longitude?: number;
  latitude?: number;
  /** Seconds per revolution. Zero keeps the initial orientation. */
  period?: number;
  className?: string;
};

function renderStill(image: HTMLImageElement, view: PlanetView, size: number) {
  const atlas = document.createElement("canvas");
  atlas.width = image.naturalWidth;
  atlas.height = image.naturalHeight;
  const source = atlas.getContext("2d");
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.dataset.renderer = "still";
  const context = canvas.getContext("2d");
  if (!source || !context) return null;
  source.drawImage(image, 0, 0);
  const pixels = context.createImageData(size, size);
  projectPlanet(pixels, source.getImageData(0, 0, atlas.width, atlas.height), view);
  context.putImageData(pixels, 0, 0);
  return canvas;
}

export function CalloutGlobe({
  kind,
  texture,
  longitude = 27,
  latitude = 30,
  period = 120,
  className,
}: GlobeProps) {
  const container = useRef<HTMLDivElement>(null);
  const reduce = useMotionPolicy();
  useEffect(() => {
    const host = container.current;
    if (!host) return;
    const view = { kind, latitude, longitude };
    const image = new Image();
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let renderer: ReturnType<typeof createSphere> = null;
    let canvas: HTMLCanvasElement | null = null;
    let frame = 0;
    let previous: number | null = null;
    let rotation = 0;
    let visible = false;
    let loaded = false;
    let failed = false;

    function tick(now: number) {
      if (!renderer) return;
      if (previous === null || now - previous >= 1000 / 24) {
        if (previous !== null) rotation = (rotation + (now - previous) / (period * 1000)) % 1;
        renderer.draw(rotation);
        previous = now;
      }
      frame = requestAnimationFrame(tick);
    }

    function release() {
      cancelAnimationFrame(frame);
      previous = null;
      canvas?.removeEventListener("webglcontextlost", lost);
      renderer?.dispose();
      renderer = null;
      canvas?.remove();
      canvas = null;
    }

    function lost() {
      failed = true;
      release();
      sync();
    }

    function sync() {
      cancelAnimationFrame(frame);
      previous = null;
      if (!loaded || !visible || document.hidden || !host || !host.clientWidth) return;
      const size = Math.ceil(host.clientWidth * Math.min(2, window.devicePixelRatio));
      if (!failed && !motion.matches && !reduce && period > 0) {
        if (!renderer) {
          release();
          const next = document.createElement("canvas");
          next.dataset.renderer = "webgl";
          try {
            renderer = createSphere(next, image, view);
          } catch {
            // Some managed browsers throw on a WebGL context request.
            renderer = null;
          }
          if (renderer) {
            canvas = next;
            next.addEventListener("webglcontextlost", lost);
            host.append(next);
          } else {
            failed = true;
          }
        }
        if (canvas && renderer) {
          const side = Math.min(size, 1024);
          if (canvas.width !== side || canvas.height !== side) canvas.width = canvas.height = side;
          frame = requestAnimationFrame(tick);
          return;
        }
      }
      const side = Math.min(size, 640);
      if (!renderer && canvas?.width === side) return;
      release();
      canvas = renderStill(image, view, side);
      if (canvas) host.append(canvas);
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const resize = new ResizeObserver(sync);
    observer.observe(host);
    resize.observe(host);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    image.onload = () => {
      loaded = true;
      sync();
    };
    image.src = texture;
    return () => {
      image.onload = null;
      resize.disconnect();
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
      release();
    };
  }, [kind, longitude, latitude, period, texture, reduce]);

  return (
    <div
      ref={container}
      data-planet={kind}
      aria-hidden="true"
      className={cn(
        "pointer-events-none aspect-square overflow-hidden rounded-full [&>canvas]:block [&>canvas]:size-full",
        className,
      )}
    />
  );
}
