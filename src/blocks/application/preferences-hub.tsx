// ReUI's free c-sidebar-3 collapsible navigation with panel buttons and badges.
// https://reui.io/r/radix-nova/c-sidebar-3.json, MIT (c) Keenthemes.
import { useEffect, useId, useRef, useState } from "react";
import { Building2, Check, ChevronDown, Code, UserRoundCog } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { ReuiSidebar } from "@/components/reui/sidebar";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { Spinner } from "@/components/ui/spinner";
import type { BlockProps } from "@/data/types";
import { AccountCard } from "./preferences-personal-layout";
import { HubControl } from "./preferences-hub-fields";
import { changeHub, mergeHubSection, reviewHub } from "./preferences-hub-model";
import {
  hubDefaults,
  hubGroups,
  hubSections,
  type HubName,
  type HubSection,
} from "./preferences-hub-sections";
import "./preferences-hub-layout.css";

const groups = [
  { label: "Account", icon: UserRoundCog },
  { label: "Workspace", icon: Building2 },
  { label: "Developers", icon: Code },
] as const;

function SectionBadge({ name, small = false }: { name: HubName; small?: boolean }) {
  if (name !== "Authentication" && name !== "Billing") return null;
  const active = name === "Authentication";
  return (
    <Badge
      variant={active ? "success-light" : "secondary"}
      className={small ? "ms-auto text-[10px]" : undefined}
      size={small ? "sm" : "default"}
    >
      {active ? "Active" : "Pro"}
    </Badge>
  );
}

function HubNavigation({
  active,
  select,
  busy,
  panelId,
}: {
  active: HubName;
  select: (next: HubName) => void;
  busy: boolean;
  panelId: string;
}) {
  return (
    <ReuiSidebar
      role="navigation"
      aria-label="Profile settings"
      collapsible="none"
      width={224}
      className="h-auto w-full min-w-0 bg-transparent"
    >
      <SidebarGroup className="p-0">
        <SidebarGroupLabel>Profile Settings</SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu className="gap-0">
            {groups.map(({ label, icon: Icon }) => (
              <Collapsible key={label} asChild defaultOpen>
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton type="button" className="group/section">
                      <Icon />
                      <span>{label}</span>
                      <ChevronDown className="ms-auto text-muted-foreground transition-transform group-aria-[expanded=false]/section:-rotate-90" />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      {hubGroups[label].map((name) => (
                        <SidebarMenuSubItem key={name}>
                          <SidebarMenuSubButton
                            asChild
                            isActive={active === name}
                            className="w-full data-[active=false]:not-hover:bg-transparent"
                          >
                            <button
                              type="button"
                              aria-label={name}
                              aria-controls={panelId}
                              aria-current={active === name ? "page" : undefined}
                              disabled={busy}
                              onClick={() => select(name)}
                            >
                              <span>{name}</span>
                              <SectionBadge name={name} small />
                            </button>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>
            ))}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </ReuiSidebar>
  );
}

export default function AccountHub({ block }: BlockProps) {
  const uid = useId();
  const [active, setActive] = useState<HubName>("Authentication");
  const [saved, setSaved] = useState(hubDefaults);
  const [draft, setDraft] = useState(hubDefaults);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState("");
  const timer = useRef<number | undefined>(undefined);
  const heading = useRef<HTMLHeadingElement>(null);
  const root = useRef<HTMLElement>(null);
  const section: HubSection = hubSections[active];
  const review = reviewHub(active, draft);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  function select(next: HubName) {
    if (busy) return;
    setActive(next);
    setAttempted(false);
    setFeedback("");
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "nearest" });
    });
  }
  function back() {
    const area = root.current;
    const group = groups.find(({ label }) => hubGroups[label].some((name) => name === active));
    const target =
      area?.querySelector<HTMLElement>('button[aria-current="page"]') ??
      Array.from(area?.querySelectorAll<HTMLButtonElement>("button[aria-expanded]") ?? []).find(
        (button) => button.textContent === group?.label,
      );
    target?.focus();
  }
  function save() {
    if (busy) return;
    const first = Object.keys(review.errors)[0];
    if (first) {
      setAttempted(true);
      document.getElementById(uid + "-" + first)?.focus();
      return;
    }
    setFeedback("");
    setBusy(true);
    timer.current = window.setTimeout(() => {
      setSaved(mergeHubSection(active, saved, review.value));
      setDraft(review.value);
      setAttempted(false);
      setBusy(false);
      setFeedback(active + " saved in this preview.");
    }, 900);
  }
  function cancel() {
    setDraft(mergeHubSection(active, draft, saved));
    setAttempted(false);
    setFeedback("Restored the saved " + active.toLowerCase() + " settings.");
  }
  const actions = (
    <>
      <span
        role="status"
        aria-live="polite"
        className="me-auto text-xs text-muted-foreground empty:hidden"
      >
        {feedback}
      </span>
      <Button type="button" variant="outline" disabled={busy} onClick={cancel}>
        Cancel
      </Button>
      <Button type="submit" aria-label="Save Changes" disabled={busy}>
        {busy ? <Spinner aria-hidden /> : <Check />}
        {busy ? "Saving…" : "Save Changes"}
      </Button>
    </>
  );
  return (
    <section
      className="reui-reference mx-auto w-full max-w-[62.5rem] min-w-0 p-6 text-sm"
      aria-label={block.name}
      ref={root}
    >
      <SidebarProvider
        keyboardShortcut={false}
        className="grid min-h-0 min-w-0 items-start gap-5 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-8"
      >
        <HubNavigation active={active} busy={busy} panelId={uid} select={select} />
        <form
          id={uid}
          aria-label={active}
          aria-busy={busy}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
          className="relative min-w-0 space-y-4 md:pt-3"
        >
          <header className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1
                ref={heading}
                tabIndex={-1}
                className="scroll-mt-4 text-xl font-semibold tracking-tight outline-none"
                onKeyDown={(event) => {
                  if (event.key === "Escape") back();
                }}
              >
                {active}
              </h1>
              <SectionBadge name={active} />
            </div>
            <p className="text-muted-foreground">{section.summary}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="sr-only focus:not-sr-only"
              onClick={back}
            >
              Return to navigation
            </Button>
          </header>
          <fieldset disabled={busy} className="min-w-0 space-y-4">
            {section.cards.map(({ title, description, fields }, index) => (
              <AccountCard
                key={title}
                className="hub-card"
                title={title}
                description={description}
                footer={index === section.cards.length - 1 ? actions : undefined}
              >
                {fields.map((field) => (
                  <HubControl
                    key={field.id}
                    idPrefix={uid}
                    field={field}
                    values={draft}
                    error={attempted ? review.errors[field.id] : undefined}
                    change={(id, value) => {
                      if (busy) return;
                      setDraft((current) => changeHub(current, id, value));
                      setFeedback("");
                    }}
                  />
                ))}
              </AccountCard>
            ))}
          </fieldset>
        </form>
      </SidebarProvider>
    </section>
  );
}
