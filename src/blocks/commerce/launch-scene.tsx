import { useId } from "react";
import "./launch-scene.css";

// Original projection shared by the usage chart and service tiles. The
// surrounding surface stays presentational so the native buttons own focus.
export function Ground({ caption }: { caption: string }) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
      viewBox="0 0 620 500"
    >
      <defs>
        <pattern width="87" height="50" patternUnits="userSpaceOnUse" id={id + "grid"}>
          <path
            d="M0 25 43.5 0 87 25 43.5 50Z"
            fill="none"
            stroke="currentColor"
            strokeOpacity=".12"
          />
        </pattern>
        <radialGradient id={id + "gradient"}>
          <stop offset="25%" stopColor="white" />
          <stop offset="100%" stopColor="white" stopOpacity="0" />
        </radialGradient>
        <mask id={id + "mask"}>
          <rect x="-150" y="-50" width="920" height="630" fill={"url(#" + id + "gradient)"} />
        </mask>
      </defs>
      <rect
        x="-150"
        y="-50"
        width="920"
        height="630"
        mask={"url(#" + id + "mask)"}
        fill={"url(#" + id + "grid)"}
      />
      <text
        fill="currentColor"
        fillOpacity=".85"
        fontSize="31"
        fontWeight="500"
        textAnchor="middle"
        transform="translate(407 397) rotate(-30) skewX(21)"
      >
        {caption}
      </text>
    </svg>
  );
}
