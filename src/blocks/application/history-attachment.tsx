import { Download, Paperclip } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatBytes } from "@/hooks/use-file-upload";
import { downloadContent } from "./navbar-variants/toolbars/download";
import { historyBlob, type HistoryFile } from "./history-files";

export function Attachment({
  file: { name, content },
  compact,
  onRead,
}: {
  file: HistoryFile;
  compact?: boolean;
  onRead?: () => void;
}) {
  const blob = useMemo(() => historyBlob({ name, content }), [name, content]);
  const size = formatBytes(blob.size, 1);
  function download() {
    onRead?.();
    downloadContent(name, blob);
  }
  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) onRead?.();
      }}
    >
      <ButtonGroup aria-label={name} className="max-w-full">
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            title={name}
            className="min-w-0 shrink font-medium"
          >
            <Paperclip />
            <span className="truncate">{name}</span>
            {!compact && <span className="text-muted-foreground">({size})</span>}
          </Button>
        </DialogTrigger>
        <Button
          type="button"
          aria-label={"Download " + name}
          onClick={download}
          variant="outline"
          size="icon-sm"
        >
          <Download className="size-3.5" />
        </Button>
      </ButtonGroup>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader className="min-w-0 pe-6">
          <DialogTitle className="wrap-anywhere">{name}</DialogTitle>
          <DialogDescription>
            Local sample · {size}
            {name.endsWith(".zip") && " · summary.txt"}
          </DialogDescription>
        </DialogHeader>
        <pre className="max-h-[48dvh] min-w-0 overflow-y-auto rounded-lg bg-muted p-3 font-mono text-xs leading-5 wrap-anywhere whitespace-pre-wrap">
          {content}
        </pre>
        <DialogFooter>
          <Button onClick={download}>
            <Download /> Download
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
