import { useState, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  readWorkspace,
  type SectionName,
  type PageValues,
  storageKey,
  initialMembers,
  owner,
  sections,
  PageContext,
} from "./account-admin-state";
import { mutedClass } from "./account-admin-fields";
import { General, Profile } from "./account-admin-identity";
import { Members, Permissions } from "./account-admin-members";
import { Notifications } from "./account-admin-notifications";
import { Integrations } from "./account-admin-integrations";
import "../reference.css";

export default function AccountAdmin() {
  const [saved, setSaved] = useState(readWorkspace);
  const [draft, setDraft] = useState(saved);
  const [active, setActive] = useState<SectionName>("General");
  const [feedback, setFeedback] = useState("");
  const form = useRef<HTMLFormElement>(null);
  const page = draft[active];
  function edit(update: (page: PageValues) => PageValues) {
    setDraft((state) => ({ ...state, [active]: update(state[active]) }));
    setFeedback("");
  }
  function save() {
    if (!form.current?.reportValidity()) return;
    const next = { ...saved, [active]: page };
    setSaved(next);
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(next));
      setFeedback(
        active === "Notifications"
          ? "Notification preferences saved."
          : active + " settings saved.",
      );
    } catch {
      setFeedback("Settings saved for this preview. Browser storage is unavailable.");
    }
  }
  const roster = (saved.Members.roster ?? initialMembers).map((member) =>
    member.id === owner.id
      ? {
          ...member,
          name: saved.Profile.text["Full Name"] ?? owner.name,
          email: saved.Profile.text["Email Address"] ?? owner.email,
        }
      : member,
  );
  const panels: Record<SectionName, ReactNode> = {
    General: <General />,
    Profile: <Profile />,
    Members: <Members profile={saved.Profile} />,
    Permissions: <Permissions members={roster} />,
    Notifications: <Notifications />,
    Integrations: <Integrations />,
  };
  return (
    <section
      aria-label="Account admin"
      className="reui-reference mx-auto w-full max-w-[928px] px-4 py-4 text-sm text-foreground sm:py-12"
    >
      <header className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold leading-8 tracking-tight">Admin Settings</h1>
          <p className={"mt-px " + mutedClass}>
            Manage your profile, workspace defaults, access, and connected tools.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setDraft((state) => ({ ...state, [active]: saved[active] }));
              setFeedback(active + " changes canceled.");
            }}
          >
            Cancel
          </Button>
          <Button type="button" onClick={save}>
            Update
          </Button>
        </div>
      </header>
      <div
        role="status"
        aria-live="polite"
        className={feedback ? "mb-3 text-sm text-muted-foreground" : "sr-only"}
      >
        {feedback}
      </div>
      <Tabs
        value={active}
        onValueChange={(value) => {
          if (sections.some(({ name }) => name === value)) {
            setActive(value as SectionName);
            setFeedback("");
          }
        }}
        className="min-w-0 gap-10"
      >
        <ScrollArea
          role="region"
          aria-label="Admin settings navigation"
          type="auto"
          className="-mb-2 min-w-0 max-w-full"
        >
          <div className="w-max pb-2">
            <TabsList
              variant="line"
              aria-label="Admin settings sections"
              className="h-[54px] w-max gap-6 px-[3px] py-2"
            >
              {sections.map(({ name, icon: Icon }) => (
                <TabsTrigger key={name} value={name} className="h-[38px] gap-2 px-0">
                  <Icon aria-hidden="true" />
                  {name}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
        {sections.map(({ name }) => (
          <TabsContent key={name} value={name} className="min-w-0">
            {active === name && (
              <PageContext.Provider value={{ page, update: edit }}>
                <form
                  ref={form}
                  onSubmit={(event) => event.preventDefault()}
                  className="grid min-w-0 gap-10"
                >
                  {panels[name]}
                </form>
              </PageContext.Provider>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
}
