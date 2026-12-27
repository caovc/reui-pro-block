// Adapt the free ReUI c-file-upload-4 gallery (MIT, Keenthemes) to a
// compact five-file row. The wizard hook owns drag, validation and blob URLs.
import { useEffect } from "react";
import { CircleAlert, Plus, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";
import type { FileMetadata, FileWithPreview } from "@/hooks/use-file-upload";
import { useProductGallery } from "./wizard-product-media";

export function ProductMedia({
  initialFiles,
  onFiles,
}: {
  initialFiles: FileMetadata[];
  onFiles: (files: FileWithPreview[]) => void;
}) {
  const [{ files, isDragging, errors }, actions] = useProductGallery(initialFiles, 5);
  useEffect(() => {
    onFiles(files);
  }, [files, onFiles]);

  return (
    <div className="min-w-0 space-y-2">
      <div
        role="group"
        aria-label="Product thumbnails"
        onDragEnter={actions.handleDragEnter}
        onDragLeave={actions.handleDragLeave}
        onDragOver={actions.handleDragOver}
        onDrop={actions.handleDrop}
        data-dragging={isDragging}
        className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-4 rounded-lg border border-dashed p-4 data-[dragging=true]:border-primary data-[dragging=true]:bg-primary/5 max-[360px]:gap-x-2 max-[360px]:px-3"
      >
        <input
          {...actions.getInputProps({
            "aria-label": "Upload product thumbnails",
            tabIndex: -1,
            className: "sr-only",
          })}
        />
        <Button
          type="button"
          size="sm"
          className="h-6.5 gap-1 text-xs"
          onClick={actions.openFileDialog}
        >
          <Plus />
          Add Files
        </Button>
        {files.map(({ id, file, preview }) => (
          <div key={id} className="group relative size-12 shrink-0">
            <img
              src={preview}
              alt={file.name}
              className="size-full rounded-lg border bg-muted object-cover"
            />
            <Button
              type="button"
              variant="outline"
              size="icon-xs"
              aria-label={"Remove " + file.name}
              className="absolute -top-2 -right-2 size-5 rounded-full bg-background shadow-sm sm:group-focus-within:opacity-100 sm:group-hover:opacity-100 sm:[@media(hover:hover)]:opacity-0"
              onClick={() => actions.removeFile(id)}
            >
              <X className="size-3" />
            </Button>
          </div>
        ))}
        <span aria-live="polite" className="ml-auto text-xs text-muted-foreground tabular-nums">
          {files.length}/5
        </span>
      </div>
      {errors.length > 0 && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertDescription className="[overflow-wrap:anywhere]">
            {errors.join(" ")}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
