import { useCallback, useEffect, useRef } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockDownloadButton,
  CodeBlockHeader,
  CodeBlockTitle,
  CodeBlockWrapToggle,
  type CodeBlockProps,
} from "@/components/reui/code-block/code-block";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Kbd } from "@/components/ui/kbd";
import { toast } from "sonner";

function manualCopy() {
  toast.error("Could not copy. Select the text to copy it manually.");
}

export function CopyValue({
  label,
  value,
  onCopy,
  onCopyError = manualCopy,
}: {
  label: string;
  value: string;
  onCopy?: () => void;
  onCopyError?: () => void;
}) {
  return (
    <CodeBlockCopyButton
      key={value}
      value={value}
      labels={{ copy: label }}
      position="inline"
      size="icon-xs"
      title={label}
      onClickCapture={() => {
        if (!navigator.clipboard?.writeText) onCopyError();
      }}
      onCopy={onCopy}
      onCopyError={onCopyError}
    />
  );
}

export function RecordNavigator({
  kind,
  id,
  index,
  count,
  onSelect,
  labels,
}: {
  kind: string;
  id: string;
  index: number;
  count: number;
  onSelect: (next: number) => void;
  labels?: { copy: string; previous: string; next: string };
}) {
  const bar = useRef<HTMLDivElement>(null);
  const select = useCallback(
    (next: number, fromShortcut = false) => {
      // Disabling the focused arrow at the first or last record can send focus
      // to document.body, where the sheet no longer receives J/K.
      if (fromShortcut || next === 0 || next === count - 1) {
        bar.current?.focus({ preventScroll: true });
      }
      onSelect(next);
    },
    [count, onSelect],
  );
  useEffect(() => {
    const panel = bar.current?.closest<HTMLElement>('[role="dialog"]');
    if (!panel) return;
    function step(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        !(event.target instanceof HTMLElement) ||
        event.target.closest(
          'input, textarea, select, [contenteditable], [role="combobox"], [role="menu"], [role="listbox"]',
        )
      )
        return;
      const key = event.key.toLowerCase();
      if (key !== "j" && key !== "k") return;
      const next = index + (key === "j" ? 1 : -1);
      if (next >= 0 && next < count) {
        event.preventDefault();
        select(next, true);
      }
    }
    panel.addEventListener("keydown", step);
    return () => panel.removeEventListener("keydown", step);
  }, [index, count, select]);

  return (
    <div
      ref={bar}
      tabIndex={-1}
      role="group"
      aria-label={`Current ${kind}`}
      className="flex flex-wrap items-center justify-between gap-2 rounded-sm outline-offset-2"
    >
      <div className="flex items-center gap-1">
        <code className="text-xs font-medium">{id}</code>
        <CopyValue value={id} label={labels?.copy ?? `Copy ${kind} ID`} />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground tabular-nums" aria-live="polite" aria-atomic>
          {index + 1} of {count}
        </span>
        <ButtonGroup aria-label={`Browse ${kind}s`}>
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-label={labels?.previous ?? `Previous ${kind}`}
            aria-keyshortcuts="k"
            disabled={index === 0}
            onClick={() => select(index - 1)}
          >
            <ChevronUp />
            <Kbd className="max-sm:hidden">K</Kbd>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-label={labels?.next ?? `Next ${kind}`}
            aria-keyshortcuts="j"
            disabled={index === count - 1}
            onClick={() => select(index + 1)}
          >
            <ChevronDown />
            <Kbd className="max-sm:hidden">J</Kbd>
          </Button>
        </ButtonGroup>
      </div>
    </div>
  );
}

export function InspectorCode({
  title,
  copyLabel,
  download = true,
  ...props
}: CodeBlockProps & { title: string; copyLabel: string; download?: boolean }) {
  return (
    <CodeBlock label={title} showLineNumbers {...props} className="min-w-0 rounded-xl">
      <CodeBlockHeader className="flex-wrap gap-1">
        <CodeBlockTitle className="min-w-0 flex-1 truncate text-xs" title={title}>
          {title}
        </CodeBlockTitle>
        <CodeBlockWrapToggle size="sm" aria-label="Wrap lines" />
        {download && <CodeBlockDownloadButton filename={title} label={`Download ${title}`} />}
        <CodeBlockCopyButton
          labels={{ copy: copyLabel }}
          onClickCapture={() => {
            if (!navigator.clipboard?.writeText) manualCopy();
          }}
          onCopyError={manualCopy}
        />
      </CodeBlockHeader>
      <div className="max-h-96 overflow-auto">
        <CodeBlockContent preserveLineBreaks />
      </div>
    </CodeBlock>
  );
}
