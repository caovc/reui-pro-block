// Original Bricklane decorations. Both draw procedurally and have a static reduced-motion frame.
import { useEffect, useRef } from "react";
import { useMotionPolicy } from "@/components/ui/motion-policy";

function wave(context: CanvasRenderingContext2D) {
  const screen = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const { width, height } = context.canvas;
  const frame = context.createImageData(width, height);
  return (time: number) => {
    for (let x = 0; x < width; x++) {
      const crest =
        height *
        (0.25 +
          0.11 * Math.sin(x * 0.018 + time * 0.42) +
          0.045 * Math.cos(x * 0.052 - time * 0.6));
      for (let y = 0; y < height; y++) {
        const density = (y - crest) / height;
        const index = 4 * (y * width + x);
        frame.data[index] = frame.data[index + 1] = frame.data[index + 2] = 128;
        frame.data[index + 3] = density * 18 > screen[(x % 4) + 4 * (y % 4)] ? 255 : 0;
      }
    }
    context.putImageData(frame, 0, 0);
  };
}

function globe(context: CanvasRenderingContext2D) {
  const { width, height } = context.canvas;
  const radius = Math.min(width * 1.2, height * 0.5);
  const count = Math.min(2800, Math.max(820, Math.round(height / 12) * 18));
  // Equal-area samples on the unit sphere, projected through a rotating camera.
  const points = Array.from({ length: count }, (_, i) => {
    const y = 1 - (2 * i + 1) / count;
    const ring = Math.sqrt(1 - y * y);
    const longitude = i * Math.PI * (3 - Math.sqrt(5));
    return { x: ring * Math.cos(longitude), y, z: ring * Math.sin(longitude) };
  });
  context.fillStyle = "#91a8ff";
  return (time: number) => {
    context.clearRect(0, 0, width, height);
    const yaw = time * 0.075,
      pitch = 0.34 + 0.12 * Math.cos(time * 0.14);
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    const centerX = width * (0.48 + 0.15 * Math.sin(time * 0.09));
    const centerY = height * 0.52;
    for (const point of points) {
      const u = point.x * c - point.z * s;
      const forward = point.x * s + point.z * c;
      const v = point.y * cp - forward * sp;
      const z = point.y * sp + forward * cp;
      if (z <= 0) continue;
      const lens = 3 / (3 - z);
      const x = centerX + radius * lens * u;
      const y = centerY + radius * lens * v;
      if (x < 0 || x > width || y < 0 || y > height) continue;
      const light = (0.5 + 0.5 * Math.sin(point.x * 11 + point.y * 9 + time * 0.27)) * z;
      context.globalAlpha = 0.06 + light * 0.36;
      context.beginPath();
      context.arc(x, y, Math.max(0.6, width / 320) * (0.62 + light), 0, 2 * Math.PI);
      context.fill();
    }
  };
}

export function SidebarArt({ kind }: { kind: "globe" | "wave" }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = useMotionPolicy();
  useEffect(() => {
    const node = canvas.current;
    const context = node?.getContext("2d");
    if (!node || !context) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let frame = 0;
    let last = -Infinity;
    let draw: (time: number) => void;
    function tick(time: number) {
      if (time - last >= 1000 / 20) {
        last = time;
        draw(time / 1000);
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (!draw || !visible || document.hidden) return;
      if (reduce || media.matches) draw(0);
      else {
        last = -Infinity;
        frame = requestAnimationFrame(tick);
      }
    }
    const resize = new ResizeObserver(() => {
      if (!node.clientWidth || !node.clientHeight) {
        cancelAnimationFrame(frame);
        return;
      }
      const scale = kind === "wave" ? 1 / 3 : Math.min(2, window.devicePixelRatio || 1);
      node.width = Math.max(1, Math.round(node.clientWidth * scale));
      node.height = Math.max(1, Math.round(node.clientHeight * scale));
      draw = kind === "wave" ? wave(context) : globe(context);
      sync();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(node);
    resize.observe(node);
    document.addEventListener("visibilitychange", sync);
    media.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      media.removeEventListener("change", sync);
    };
  }, [kind, reduce]);
  return (
    <canvas
      ref={canvas}
      data-art={kind}
      aria-hidden="true"
      className={
        kind === "wave"
          ? "pointer-events-none absolute inset-x-0 bottom-0 h-[min(22rem,35svh)] w-full opacity-[0.14] [image-rendering:pixelated]"
          : "pointer-events-none absolute inset-0 size-full"
      }
    />
  );
}
