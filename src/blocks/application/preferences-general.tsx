// This page reuses the full Lucent settings form, including the ReUI ColorPicker,
// Frame and upload hook. A text import is applied to the local draft only.
import { LucentGeneralSettings } from "@/templates/workflow/lucent-general-settings";
import "@/templates/workflow/lucent-preferences.css";
import { readOriginList } from "./preferences-general-model";

async function readOrigins(file: File) {
  const text = await file.text();
  return readOriginList(text);
}

export default function GeneralPreferences() {
  return (
    <section
      aria-label="Project preferences"
      className="reui-reference min-h-svh p-8 text-sm max-[365px]:p-4 sm:p-16"
    >
      <div
        className="wf-lucent-preferences mx-auto max-w-3xl
       [&_.wf-lucent-general>[data-slot=frame]]:bg-muted/50!
       [&_.wf-lucent-general>[data-slot=frame]>[data-slot=frame-panel-header]]:p-3!
       min-[761px]:[&_.workspace-settings-row]:grid-cols-2!
       min-[761px]:[&_.workspace-settings-row]:items-center!
       [&_.wf-lucent-general_[data-slot=toggle-group]]:flex-wrap!
       [&_.wf-lucent-general_[data-slot=color-picker-swatches]]:flex-wrap!
       [&_.wf-lucent-origin-actions]:sm:justify-end
       [&_.wf-lucent-general-fields]:min-w-0"
      >
        <LucentGeneralSettings readOrigins={readOrigins} accentLabel="Upgrade to Pro" />
      </div>
    </section>
  );
}
