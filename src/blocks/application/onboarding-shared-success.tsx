import { useState } from "react";
import { CircleCheck } from "lucide-react";
import { IconStack } from "@/components/reui/icon-stack";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type { OnboardingFlow } from "./onboarding-shared";

export function OnboardingSuccess({ flow, onOpen }: { flow: OnboardingFlow; onOpen?: () => void }) {
  const [opened, setOpened] = useState(false);
  const { values, panelRef } = flow;
  const title = values.workspace.trim();
  return (
    <div
      role="tabpanel"
      aria-label="Workspace ready"
      id={flow.uid + "-panel"}
      tabIndex={-1}
      ref={panelRef}
      className="my-auto flex w-full min-w-0 flex-col items-center gap-5 text-center outline-none [overflow-wrap:anywhere]"
    >
      {opened ? (
        <Avatar className="size-16">
          <AvatarImage alt="" src={values.avatar || undefined} />
          <AvatarFallback>{values.name.trim().slice(0, 1)}</AvatarFallback>
        </Avatar>
      ) : (
        <IconStack className="h-24 w-22">
          <CircleCheck className="size-6 text-foreground" />
        </IconStack>
      )}
      <div className="w-full min-w-0 space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">
          {title}
          {opened ? "" : " is ready"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {opened
            ? "Welcome, " + values.name.trim() + "."
            : "Your workspace is ready for its first project."}
        </p>
      </div>
      {opened && (
        <div className="grid w-full min-w-0 gap-3 text-left text-sm">
          <Separator />
          <p className="font-medium">
            {values.role} · {values.teamSize}
          </p>
          <p>{values.goals.join(" · ")}</p>
          {values.agent && <p>Agent · {values.agent}</p>}
          <p className="text-muted-foreground">
            {values.invites.filter((email) => email.trim()).length} local invitations. No emails
            were sent.
          </p>
        </div>
      )}
      <div className="grid w-full min-w-0 grid-cols-1 gap-2">
        {opened ? (
          <Button type="button" onClick={flow.reset}>
            Start over
          </Button>
        ) : (
          <Button type="button" onClick={onOpen ?? (() => setOpened(true))}>
            <span className="truncate">Open {title}</span>
          </Button>
        )}
        <Button type="button" variant="ghost" onClick={() => flow.go(1)}>
          Review setup
        </Button>
      </div>
    </div>
  );
}
