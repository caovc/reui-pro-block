import { ArrowLeft, Lock, RotateCcw, Save } from "lucide-react";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DashboardDialog } from "./dash-shared";
import { InspectorCode } from "./technical-inspector";
import { memberId, type Member } from "./editor-member-model";
import { MemberMenu } from "./editor-member-records";

type Action = { name: "users" | "payload" | "access"; trigger: HTMLElement | null };

export function MemberHeader({
  member,
  draft,
  photo,
  suspended,
  dirty,
  notice,
  refresh,
  toggleAccess,
  discard,
  save,
}: {
  member: Member;
  draft: Member;
  photo?: string;
  suspended: boolean;
  dirty: boolean;
  notice: string;
  refresh: () => void;
  toggleAccess: () => void;
  discard: () => void;
  save: () => void;
}) {
  const [action, setAction] = useState<Action | null>(null);
  const access = suspended ? "Restore access" : "Suspend access";
  const name = member.first + " " + member.last;
  function close() {
    setAction(null);
  }
  return (
    <header className="min-w-0">
      <Button
        type="button"
        variant="ghost"
        className="mb-5"
        onClick={(event) => setAction({ name: "users", trigger: event.currentTarget })}
      >
        <ArrowLeft />
        Users
      </Button>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar className="size-14 border">
            <AvatarImage src={photo} alt="" />
            <AvatarFallback>
              {member.first[0]}
              {member.last[0]}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 space-y-0.5">
            <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere">{name}</h1>
            <p className="text-muted-foreground">
              {member.role} <span aria-hidden>·</span> {suspended ? "Suspended" : "Active today"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Profile payload preview"
            onClick={(event) => setAction({ name: "payload", trigger: event.currentTarget })}
          >
            <Lock />
          </Button>
          <MemberMenu
            label="Open profile actions"
            copy={memberId}
            copyLabel="Copy user ID"
            actions={[
              { name: "Refresh identity data", run: refresh },
              {
                name: access,
                dialog: true,
                destructive: !suspended,
                run: (trigger) => setAction({ name: "access", trigger }),
              },
            ]}
          />
          {dirty && (
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Discard changes"
              onClick={discard}
            >
              <RotateCcw />
            </Button>
          )}
          <Button type="button" onClick={save}>
            <Save />
            Save Profile
          </Button>
        </div>
      </div>
      <p role="status" className="mt-2 text-muted-foreground empty:hidden sm:text-end">
        {notice}
      </p>
      {action?.name === "users" && (
        <DashboardDialog
          title="Users"
          description="Members in this preview."
          returnTo={action.trigger}
          onClose={close}
        >
          <Button
            type="button"
            variant="outline"
            className="h-auto min-w-0 flex-wrap justify-start whitespace-normal"
            onClick={close}
          >
            <span className="min-w-0 wrap-anywhere">{name}</span>
            <span className="text-muted-foreground">{member.role}</span>
          </Button>
        </DashboardDialog>
      )}
      {action?.name === "payload" && (
        <DashboardDialog
          title="Profile payload preview"
          description="Unsaved fields are included. Image data stays on your device."
          returnTo={action.trigger}
          onClose={close}
        >
          <InspectorCode
            title="profile.json"
            language="json"
            copyLabel="Copy profile JSON"
            code={JSON.stringify({ id: memberId, ...draft, hasPhoto: !!photo, suspended }, null, 2)}
          />
        </DashboardDialog>
      )}
      {action?.name === "access" && (
        <DashboardDialog
          title={access + "?"}
          description={
            "Change access for " +
            name +
            " in this preview only. You can reverse this from the profile actions menu."
          }
          returnTo={action.trigger}
          onClose={close}
        >
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button
              type="button"
              variant={suspended ? "default" : "destructive"}
              onClick={() => {
                toggleAccess();
                close();
              }}
            >
              {access}
            </Button>
          </div>
        </DashboardDialog>
      )}
    </header>
  );
}
