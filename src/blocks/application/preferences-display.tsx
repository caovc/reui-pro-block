// The free ReUI c-collapsible-1 trigger wraps the section header. Preferences
// stay outside the collapsible content so unmounting a section never resets it.
import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ItemGroup } from "@/components/ui/item";
import { Choice } from "../data/grid-advanced-shared";
import { PreferencePage, PreferenceRow, PreferenceSwitch } from "./preferences-rows";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Frame className="min-w-0 p-0">
      <Collapsible defaultOpen>
        <CollapsibleTrigger asChild>
          <Button
            variant="ghost"
            className="group w-full justify-between px-4 py-2 font-semibold h-9"
          >
            {title}
            <ChevronDown className="text-muted-foreground group-aria-expanded:rotate-0 -rotate-90" />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <FramePanel className="-mx-px -mb-px p-0">
            <ItemGroup className="gap-0 divide-y">{children}</ItemGroup>
          </FramePanel>
        </CollapsibleContent>
      </Collapsible>
    </Frame>
  );
}

const choices = {
  "Default view": "Board",
  "Date format": "MM/DD/YYYY",
  "First day of week": "Monday",
  "Color theme": "System",
  "Sidebar position": "Left",
};
const toggles = {
  "Auto-save drafts": true,
  "Rich text editing": true,
  "Reduce animations": false,
  "Show tooltips": true,
};

export default function DisplayPreferences() {
  const [settings, set] = useState({ ...choices, ...toggles });
  function option(title: keyof typeof choices, description: string, options: string[]) {
    return (
      <PreferenceRow
        title={title}
        description={description}
        badge={
          title === "Color theme" ? (
            <Badge variant="focus-light" size="sm">
              Shared
            </Badge>
          ) : undefined
        }
      >
        <Choice
          label={title}
          value={settings[title]}
          onChange={(value) => set((prev) => ({ ...prev, [title]: value }))}
          options={options}
          className="w-40 max-w-full max-[380px]:w-32"
        />
      </PreferenceRow>
    );
  }
  function toggle(title: keyof typeof toggles, description: string, badge?: ReactNode) {
    return (
      <PreferenceSwitch
        title={title}
        description={description}
        badge={badge}
        value={settings[title]}
        change={(next) => set((prev) => ({ ...prev, [title]: next }))}
      />
    );
  }
  return (
    <PreferencePage
      title="Workspace Preferences"
      description="Adjust defaults that apply across your entire workspace."
    >
      <Section title="General">
        {option("Default view", "Choose which layout opens on launch.", [
          "Board",
          "List",
          "Timeline",
          "Calendar",
        ])}
        {option("Date format", "Set how dates appear across the app.", [
          "MM/DD/YYYY",
          "DD/MM/YYYY",
          "YYYY-MM-DD",
        ])}
        {option("First day of week", "Used for calendars and date pickers.", [
          "Monday",
          "Sunday",
          "Saturday",
          "Friday",
          "Thursday",
          "Wednesday",
          "Tuesday",
        ])}
        {toggle(
          "Auto-save drafts",
          "Automatically save unsaved changes.",
          <Badge variant="success-light" size="sm">
            Recommended
          </Badge>,
        )}
        {toggle(
          "Rich text editing",
          "Enable formatting toolbar in text fields.",
          <Badge size="sm" variant="outline">
            Editor
          </Badge>,
        )}
      </Section>
      <Section title="Display">
        {option("Color theme", "Choose your preferred color scheme.", ["System", "Light", "Dark"])}
        {option("Sidebar position", "Set the navigation sidebar placement.", ["Left", "Right"])}
        {toggle(
          "Reduce animations",
          "Minimize motion for accessibility.",
          <Badge variant="warning-light" size="sm">
            Accessibility
          </Badge>,
        )}
        {toggle("Show tooltips", "Display helpful hints on hover.")}
      </Section>
    </PreferencePage>
  );
}
