import { useId } from "react";
import { GitHubMark } from "@/components/icons/github-mark";
import { IconTile } from "@/components/reui/icon-tile";
import supabase from "../application/assets/card-brands/supabase.svg";
import openai from "../application/assets/card-brands/openai.svg";
import redis from "../application/assets/card-brands/redis.svg";
import discord from "../application/assets/card-brands/discord.svg";
import n8n from "../application/assets/card-extended/n8n.svg";
import replit from "./assets/invite/replit.svg";
import slack from "./assets/invite/slack.svg";
import docker from "./assets/invite/docker.svg";
import linear from "./assets/invite/linear.svg";
import clerk from "./assets/invite/clerk.svg";
import { services, tilePosition, type Integration } from "./invite-tool-model";
import "./invite-stack.css";

const marks = {
  Supabase: [supabase, "#38d197"],
  OpenAI: [openai, "#fff"],
  Replit: [replit, "#ff7400"],
  Slack: [slack, "conic-gradient(#31c084 0 25%,#efaa1f 25% 50%,#e24566 50% 75%,#29bce1 75%)"],
  Redis: [redis, "#ef4444"],
  Docker: [docker, "#00a1eb"],
  n8n: [n8n, "#fc6680"],
  Linear: [linear, "#7469ff"],
  Clerk: [clerk, "#44dfa7"],
  Discord: [discord, "#6972ff"],
};

export function ToolMark({ name }: { name: Integration }) {
  if (name === "GitHub") return <GitHubMark aria-hidden="true" className="size-full text-white" />;
  const [mark, color] = marks[name];
  return (
    <span
      aria-hidden="true"
      className="block size-full"
      style={{
        background: color,
        maskImage: "url(" + JSON.stringify(mark) + ")",
        maskSize: "contain",
        maskRepeat: "no-repeat",
        maskPosition: "center",
      }}
    />
  );
}

function GridFloor() {
  const id = useId();
  return (
    <svg viewBox="0 0 624 340" className="invite-floor absolute inset-0 size-full overflow-visible">
      <defs>
        <pattern
          id={id}
          x={392 - 130 / 3}
          y={51}
          width={260 / 3}
          height={50}
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 25L43.333 0L86.667 25L43.333 50Z"
            stroke="#ffffff"
            opacity=".085"
            strokeWidth=".65"
            fill="none"
          />
        </pattern>
      </defs>
      <rect x="-70" y="-55" width="819" height="490" fill={"url(#" + id + ")"} />
      <g
        stroke="#ffffff"
        strokeWidth=".85"
        opacity=".32"
        fill="none"
        className="invite-motion invite-traces"
      >
        <path d="M-41 202L132 302L522 77L651 152" />
        <path d="M45 102L262 227L607 27" />
        <path d="M132 2L478 202L651 102" />
      </g>
    </svg>
  );
}

export function IsometricStack({ active }: { active: Integration[] }) {
  return (
    <div aria-hidden="true" className="invite-stack">
      <GridFloor />
      {services.map((service, index) => {
        const { name } = service;
        const { x, y } = tilePosition(service);
        return (
          <div
            key={name}
            data-tool={name}
            data-connected={active.includes(name)}
            className="invite-motion invite-tool"
            style={{
              left: ((x - 41) / 624) * 100 + "%",
              top: ((y - 24) / 340) * 100 + "%",
              animationDelay: index * 68 + "ms",
            }}
          >
            <div
              className="invite-motion invite-piece"
              style={{ animationDelay: index * -0.67 + "s" }}
            >
              <svg viewBox="0 0 82 80" className="absolute size-full">
                <path
                  d="M1 23H81V53Q81 56 76 59L46 76Q41 79 36 76L6 59Q1 56 1 53Z"
                  fill="#060606"
                  stroke="#ffffff12"
                />
                <path d="M1 25L41 45V77L6 59Q1 56 1 53Z" fill="#ffffff08" />
              </svg>
              <IconTile className="invite-cap">
                <span className="block size-[52%] -rotate-45">
                  <ToolMark name={name} />
                </span>
              </IconTile>
            </div>
          </div>
        );
      })}
    </div>
  );
}
