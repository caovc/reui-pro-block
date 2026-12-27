// Free ReUI c-file-upload-4. Keep the original hook's drag/drop, validation,
// file chooser, local previews and removal in a compact schedule row.
import { CircleAlert, Plus, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { formatBytes, type useFileUpload } from "@/hooks/use-file-upload";

export function ScheduleFiles({ upload }: { upload: ReturnType<typeof useFileUpload> }) {
  const [{ files, isDragging, errors }, actions] = upload;
  return (
    <div className="grid min-w-0 grid-cols-1 gap-2">
      <div
        className="flex min-w-0 items-center gap-3 rounded-lg border border-dashed p-4 data-[dragging=true]:border-primary data-[dragging=true]:bg-primary/5 max-[350px]:p-3"
        onDragEnter={actions.handleDragEnter}
        onDragLeave={actions.handleDragLeave}
        onDragOver={actions.handleDragOver}
        onDrop={actions.handleDrop}
        data-dragging={isDragging}
      >
        <input
          {...actions.getInputProps({
            "aria-label": "Upload schedule images",
            className: "sr-only",
            tabIndex: -1,
          })}
        />
        <Button type="button" size="sm" onClick={actions.openFileDialog}>
          <Plus />
          Add files
        </Button>
        <p className="min-w-0 text-muted-foreground">
          Drop files here (max 3 files)<span className="sr-only">. Images up to 2 MB each.</span>
        </p>
      </div>
      {errors.length > 0 && (
        <Alert variant="destructive" className="min-w-0">
          <CircleAlert />
          <AlertDescription className="min-w-0 [overflow-wrap:anywhere]">
            {errors.join(" ")}
            <Button type="button" size="xs" variant="outline" onClick={actions.clearErrors}>
              Dismiss file error
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {files.map(({ file, id, preview }) => (
        <Item key={id} variant="outline" size="sm" className="min-w-0 flex-nowrap">
          <img className="size-9 shrink-0 rounded-md object-cover" alt="" src={preview} />
          <ItemContent className="min-w-0">
            <ItemTitle className="block w-full min-w-0 truncate" title={file.name}>
              {file.name}
            </ItemTitle>
            <ItemDescription>{formatBytes(file.size)}</ItemDescription>
          </ItemContent>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={"Remove " + file.name}
            onClick={() => actions.removeFile(id)}
          >
            <X />
          </Button>
        </Item>
      ))}
    </div>
  );
}
