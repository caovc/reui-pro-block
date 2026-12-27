// Free ReUI c-tabs-3 rail, paired with SettingsRow and the existing account controls.
// Copyright (c) 2025 Keenthemes Inc, MIT. See src/components/reui/REUI-LICENSE.txt.
import { useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { SettingsRow } from "./dialog-variants/workspace/settings-panel";
import {
  EmailStatus,
  IdentityControl,
  IdentityField,
  ProfileUpload,
} from "./preferences-personal-fields";
import type { IdentityState } from "./preferences-personal-state";
import "./preferences-personal-layout.css";

type Section = { label: string; icon: LucideIcon; panel: ReactNode; keepMounted?: boolean };

export function AccountTabs({
  label,
  sections,
  team = false,
}: {
  label: string;
  sections: Section[];
  team?: boolean;
}) {
  const compact = useIsMobile();
  const [section, setSection] = useState(sections[0]!.label.replaceAll(" ", "-"));
  return (
    <TooltipProvider>
      <section
        aria-label={label}
        className={cn(
          "reui-reference mx-auto w-full max-w-[62rem] min-w-0 space-y-8 p-4 text-sm sm:p-8 lg:px-12",
          team ? "lg:py-12" : "lg:py-10",
        )}
      >
        <header className="px-1">
          <h1 className="text-xl font-semibold tracking-tight">Account Settings</h1>
          <p className="leading-relaxed text-muted-foreground">
            {team
              ? "Update your account, workspace, team, and billing."
              : "Update your profile, access, notifications, and billing preferences."}
          </p>
        </header>
        <Tabs
          value={section}
          onValueChange={(value) => setSection(String(value))}
          orientation={compact ? "horizontal" : "vertical"}
          className={cn("min-w-0 gap-5 md:items-start md:gap-8", team && "max-md:gap-6")}
        >
          <div className="-m-1 min-w-0 overflow-x-auto p-1 [scrollbar-width:none] md:shrink-0">
            <TabsList
              aria-label="Account settings"
              aria-orientation={compact ? "horizontal" : "vertical"}
              className="h-auto gap-1 bg-transparent p-0 md:w-40"
            >
              {sections.map(({ label, icon: Icon }) => (
                <TabsTrigger
                  key={label}
                  value={label.replaceAll(" ", "-")}
                  className="h-8 flex-none gap-3 rounded-lg px-3 data-[state=active]:bg-muted! data-[state=active]:text-foreground md:h-[34px]"
                >
                  <Icon />
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {sections.map(({ label, panel, keepMounted = true }) => (
            <TabsContent
              forceMount
              key={label}
              value={label.replaceAll(" ", "-")}
              hidden={section !== label.replaceAll(" ", "-")}
              className={cn(
                "min-w-0 data-[state=inactive]:hidden",
                team ? "space-y-4" : "space-y-6",
              )}
            >
              {keepMounted || section === label.replaceAll(" ", "-") ? panel : null}
            </TabsContent>
          ))}
        </Tabs>
      </section>
    </TooltipProvider>
  );
}

export function AccountCard({
  title,
  description,
  children,
  footer,
  className,
}: {
  title: string;
  description: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("account-preference-card min-w-0 gap-0 rounded-2xl py-0", className)}>
      <CardHeader className="gap-0 border-b px-5 py-3.5">
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="min-w-0 divide-y px-0">{children}</CardContent>
      {footer && (
        <CardFooter className="flex-wrap justify-end gap-2 px-5 py-3">{footer}</CardFooter>
      )}
    </Card>
  );
}

export function SaveIdentity({ profile }: { profile: IdentityState }) {
  return (
    <>
      <span role="status" className="me-auto text-xs text-muted-foreground empty:hidden">
        {profile.message}
      </span>
      <Button type="button" variant="outline" onClick={profile.reset}>
        Cancel
      </Button>
      <Button type="submit">Save changes</Button>
    </>
  );
}

export function ProfileRows({ profile }: { profile: IdentityState }) {
  const team = profile.kind === "team";
  function row(
    field: "name" | "email" | "phone" | "username" | "bio",
    label: string,
    description: string,
  ) {
    return (
      <SettingsRow
        id={profile.id(field)}
        title={label}
        description={description}
        badge={field === "email" && <EmailStatus verified={profile.verified} />}
        invalid={!!profile.errors[field]}
      >
        <IdentityControl field={field} label={label} profile={profile} />
      </SettingsRow>
    );
  }
  return (
    <div className="divide-y">
      <SettingsRow
        title={team ? "Profile Photo" : "Photo"}
        description="Shown in comments and mentions."
      >
        <ProfileUpload profile={profile} />
      </SettingsRow>
      {row(
        "name",
        team ? "Full Name" : "Full name",
        team ? "Used across Bricklane." : "Used across the workspace.",
      )}
      {row("email", team ? "Email Address" : "Email address", "Primary sign-in email.")}
      {team && row("phone", "Phone Number", "Recovery and urgent alerts.")}
      {row(
        "username",
        "Username",
        team ? "Used in mentions and links." : "Visible in mentions and links.",
      )}
      <SettingsRow
        title={team ? "Public Details" : "Profile details"}
        description={
          team ? "Shown across Bricklane." : "Public details shared across the workspace."
        }
      >
        <div className="grid min-w-0 gap-3">
          <IdentityField
            label="Role"
            field="role"
            options={
              team
                ? ["Staff Product Lead", "Growth Lead", "Customer Operations"]
                : ["Engineering Lead", "Product Manager", "Designer", "Developer"]
            }
            profile={profile}
          />
          <IdentityField
            label="Time zone"
            field="timezone"
            options={
              team
                ? undefined
                : [
                    "UTC-8 (Pacific Time)",
                    "UTC-5 (Eastern Time)",
                    "UTC+0 (London)",
                    "UTC+8 (Singapore)",
                  ]
            }
            profile={profile}
          />
          <IdentityField label="Website" field="website" profile={profile} />
        </div>
      </SettingsRow>
      {row("bio", "Bio", "Short profile summary.")}
    </div>
  );
}
