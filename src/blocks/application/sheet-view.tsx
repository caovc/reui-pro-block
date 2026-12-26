// ReUI free c-switch-2 and c-radio-group-7 adapted to local view preferences.
// Layout thumbnails are original Bricklane diagrams, drawn in theme colors.
import { useId, useState } from "react";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import {
  defaults,
  layouts,
  loadPreferences,
  savePreferences,
  viewToggles,
  type ViewSettings,
} from "./sheet-settings-model";
import { SettingsForm, SettingsHint, type SettingsSheetProps } from "./sheet-settings-ui";

function LayoutThumbnail({ layout }: { layout: ViewSettings["layout"] }) {
  const deck = layout === "Command Deck";
  return (
    <svg
      aria-hidden
      viewBox="0 0 150 90"
      className="w-full rounded-md border bg-muted/50 text-muted-foreground"
    >
      <rect
        x="12"
        y="14"
        width="126"
        height="62"
        rx="5"
        className="fill-background stroke-border"
      />
      <rect x="19" y="20" width="32" height="3" rx="1.5" fill="currentColor" opacity=".55" />
      <circle cx="125" cy="21" r="3" className="fill-primary" opacity=".7" />
      <path d="M12 28H138" className="stroke-border" />
      {deck ? (
        <>
          <path d="M40 28V76" className="stroke-border" />
          {[35, 43, 51, 59].map((y) => (
            <rect
              key={y}
              x="18"
              y={y}
              width="16"
              height="3"
              rx="1.5"
              fill="currentColor"
              opacity=".32"
            />
          ))}
          {[47, 76, 105].map((x, index) => (
            <g key={x}>
              <rect x={x} y="35" width="25" height="34" rx="3" className="fill-muted" />
              <rect
                x={x + 3}
                y="39"
                width="12"
                height="3"
                rx="1.5"
                className="fill-primary"
                opacity=".6"
              />
              {Array.from({ length: index === 1 ? 1 : 2 }, (_, row) => (
                <rect
                  key={row}
                  x={x + 3}
                  y={47 + 11 * row}
                  width="19"
                  height="8"
                  rx="2"
                  className="fill-background stroke-border"
                />
              ))}
            </g>
          ))}
        </>
      ) : (
        <>
          <path d="M93 28V76" className="stroke-border" />
          {[36, 46, 56, 66].map((y, index) => (
            <g key={y}>
              <circle cx="22" cy={y} r="2" className="fill-primary" opacity=".55" />
              <rect
                x="29"
                y={y - 1.5}
                width={index % 2 ? 40 : 54}
                height="3"
                rx="1.5"
                fill="currentColor"
                opacity=".4"
              />
            </g>
          ))}
          <rect x="99" y="35" width="32" height="16" rx="3" className="fill-muted" />
          <path
            d="M103 47L110 43L117 45L126 39"
            fill="none"
            strokeWidth="2"
            strokeLinecap="round"
            className="stroke-primary"
            opacity=".65"
          />
          {[57, 63].map((y) => (
            <rect
              key={y}
              x="99"
              y={y}
              width={y === 57 ? 31 : 20}
              height="3"
              rx="1.5"
              fill="currentColor"
              opacity=".32"
            />
          ))}
        </>
      )}
    </svg>
  );
}

export default function SheetView({ onClose }: SettingsSheetProps) {
  const id = useId();
  const [view, setView] = useState(() => loadPreferences("view"));
  return (
    <SettingsForm
      label="Save"
      reset={() => setView(defaults.view)}
      submit={(event) => {
        event.preventDefault();
        savePreferences("view", view);
        onClose();
      }}
    >
      <div className="divide-y">
        {viewToggles.map(({ key, label, detail }) => (
          <Field key={key} orientation="horizontal" className="gap-3 py-3 first:pt-0">
            <FieldContent>
              <FieldLabel htmlFor={id + key}>{label}</FieldLabel>
              <FieldDescription id={id + key + "-note"} className="text-xs">
                {detail}
              </FieldDescription>
            </FieldContent>
            <Switch
              id={id + key}
              aria-label={label}
              aria-describedby={id + key + "-note"}
              size="sm"
              checked={view[key]}
              onCheckedChange={(checked) => setView((current) => ({ ...current, [key]: checked }))}
            />
          </Field>
        ))}
        <section className="grid gap-3 pt-3">
          <div className="grid gap-1">
            <div className="flex items-center gap-1">
              <h3 className="font-medium">Layout Mode</h3>
              <SettingsHint label="Layout Mode">
                Command Deck keeps actions on the left. Insight Rail puts review details on the
                right.
              </SettingsHint>
            </div>
            <p className="text-xs text-muted-foreground">Choose the layout for roadmap reviews.</p>
          </div>
          <RadioGroup
            aria-label="Layout Mode"
            className="grid min-w-0 grid-cols-2 gap-3"
            value={view.layout}
            onValueChange={(layout) =>
              setView((current) => ({ ...current, layout: layout as ViewSettings["layout"] }))
            }
          >
            {layouts.map(({ title, detail }, index) => (
              <FieldLabel
                key={title}
                htmlFor={id + "layout" + index}
                className="relative w-full min-w-0 cursor-pointer rounded-xl border p-2.5 has-[[aria-checked=true]]:border-foreground has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 sm:p-3"
              >
                <Field className="min-w-0 gap-2">
                  <RadioGroupItem
                    value={title}
                    id={id + "layout" + index}
                    aria-label={"Select " + title + " layout"}
                    aria-describedby={id + "detail" + index}
                    className="ml-auto size-4!"
                  />
                  <FieldContent className="items-center gap-2">
                    <LayoutThumbnail layout={title} />
                    <FieldTitle className="w-full justify-center text-center text-xs sm:text-sm">
                      {title}
                    </FieldTitle>
                    <FieldDescription className="sr-only" id={id + "detail" + index}>
                      {detail}
                    </FieldDescription>
                  </FieldContent>
                </Field>
              </FieldLabel>
            ))}
          </RadioGroup>
        </section>
      </div>
    </SettingsForm>
  );
}
