import { useState } from "react";
import { CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { BlockProps } from "@/data/types";
import { ToolDialog } from "./invite-connections";
import { Wordmark } from "./invite-marks";
import { InvitePanel } from "./invite-panel";
import { IsometricStack } from "./invite-stack";
import type { Integration } from "./invite-tool-model";

export default function DeveloperStack({ block }: BlockProps) {
  const [active, setActive] = useState<Integration[]>([]);
  const [changed, setChanged] = useState(false);
  const save = (names: Integration[]) => {
    setActive(names);
    setChanged(true);
  };
  return (
    <InvitePanel label={block.name}>
      <IsometricStack active={active} />
      <CardContent className="invite-integration-copy">
        <div className="flex max-w-md flex-col gap-7">
          <h2 className="text-3xl font-semibold lg:text-4xl">
            Connect Your <span className="block">Developer Stack</span>
          </h2>
          <p className="text-white/65">
            Connect your tools through MCP and give AI agents access to the services they need
            across your workflow.
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <ToolDialog active={active} onSave={save} />
            <ToolDialog active={active} onSave={save} browse />
          </div>
          {changed && (
            <p role="status" className="text-sm text-emerald-300">
              {active.length
                ? "Connected in this preview · " + active.join(", ")
                : "All example tools disconnected."}
            </p>
          )}
          <Separator className="bg-white/10" />
          <div>
            <p className="text-white/65">Tools for leading builders</p>
            <ul
              aria-label="Example tools"
              className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3"
            >
              {(["Vercel", "OpenAI", "Resend", "Clerk"] as const).map((name) => (
                <li key={name}>
                  <Wordmark name={name} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </CardContent>
    </InvitePanel>
  );
}
