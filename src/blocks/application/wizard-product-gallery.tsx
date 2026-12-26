// Gallery adapts the free ReUI c-file-upload-4 pattern. All file previews
// and draft copies are local to this editor. The illustrated shoes are original.
import { useState } from "react";
import { CircleAlert, Image as ImageIcon, Upload, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/reui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { formatBytes, type FileWithPreview } from "@/hooks/use-file-upload";
import type { useProductGallery } from "./wizard-product-media";
import { Choice, FieldLine, ProductField, Section } from "./wizard-product-fields";
import type { ProductProps } from "./wizard-product-model";

export function Gallery({
  upload,
  ...props
}: ProductProps & { upload: ReturnType<typeof useProductGallery> }) {
  const [{ files, isDragging, errors }, actions] = upload;
  const [view, setView] = useState<FileWithPreview>();
  const primary = files.find((file) => file.id === props.product.primary) ?? files[0];
  return (
    <>
      <Section title="Product Images">
        <div className="space-y-1">
          <p className="font-medium">Gallery</p>
          <p className="text-muted-foreground">
            Include the main photo, alternate angles and close-ups.
          </p>
        </div>
        <div
          onDragEnter={actions.handleDragEnter}
          onDragLeave={actions.handleDragLeave}
          onDragOver={actions.handleDragOver}
          onDrop={actions.handleDrop}
          data-dragging={isDragging}
          className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed p-4 data-[dragging=true]:border-primary data-[dragging=true]:bg-primary/5 sm:p-6"
        >
          <input
            {...actions.getInputProps({
              "aria-label": "Upload product images",
              className: "sr-only",
              tabIndex: -1,
            })}
          />
          <div className="grid size-12 place-items-center rounded-lg bg-muted text-muted-foreground">
            <ImageIcon className="size-5" />
          </div>
          <div className="min-w-0 flex-1 basis-48 space-y-1">
            <p className="font-medium">Drop product images</p>
            <p className="text-xs text-muted-foreground">
              Drop your files here or select them from your device.
            </p>
            <p className="text-xs text-muted-foreground">JPG, PNG, or WebP up to 5MB each.</p>
          </div>
          <Button variant="outline" type="button" onClick={actions.openFileDialog}>
            <Upload />
            Select images
          </Button>
        </div>
        {errors.length > 0 && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertDescription className="[overflow-wrap:anywhere]">
              {errors.join(" ")}
            </AlertDescription>
          </Alert>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium">Gallery ({files.length}/10)</p>
          <span className="text-muted-foreground">
            {formatBytes(files.reduce((total, file) => total + file.file.size, 0))}
          </span>
          <Button
            className="ml-auto"
            type="button"
            size="sm"
            variant="outline"
            disabled={!files.length}
            onClick={actions.clearFiles}
          >
            Clear all
          </Button>
        </div>
        {files.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {files.map((image) => (
              <div
                key={image.id}
                className="group relative aspect-square rounded-lg border bg-muted"
              >
                <button
                  type="button"
                  className="size-full rounded-lg"
                  aria-label={"Preview " + image.file.name}
                  onClick={() => setView(image)}
                >
                  <img
                    src={image.preview}
                    alt={image.file.name}
                    className="absolute inset-0 size-full rounded-lg object-cover"
                  />
                </button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label={"Remove " + image.file.name}
                  className="absolute right-1.5 top-1.5 rounded-full group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0"
                  onClick={() => actions.removeFile(image.id)}
                >
                  <X />
                </Button>
              </div>
            ))}
          </div>
        )}
      </Section>
      <Separator />
      <Section title="Image Mapping">
        <FieldLine label="Primary image" hint="Choose the main image used in the product preview.">
          {(id) => (
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              {primary && (
                <img
                  src={primary.preview}
                  alt=""
                  className="size-10 rounded-md border object-cover"
                />
              )}
              <div className="grid min-w-0 flex-1 basis-28">
                {primary ? (
                  <Choice
                    id={id}
                    label="Primary image"
                    value={primary.id}
                    items={files.map((image) => ({ id: image.id, label: image.file.name }))}
                    onChange={(primary) => props.update({ primary })}
                  />
                ) : (
                  <span className="text-muted-foreground">No images selected</span>
                )}
                <span className="text-xs text-muted-foreground">From uploaded product media</span>
              </div>
            </div>
          )}
        </FieldLine>
        <ProductField
          {...props}
          name="imageRule"
          label="Variant image rule"
          hint="Applied to variants without an explicit image."
          items={["Match images by first option", "Use primary image"]}
        />
        <ProductField
          {...props}
          name="alt"
          label="Alt text"
          hint="A short description for screen readers."
        />
      </Section>
      <Dialog
        open={Boolean(view)}
        onOpenChange={(open) => {
          if (!open) setView(undefined);
        }}
      >
        <DialogContent className="max-h-[90svh] grid-cols-1 overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="break-all pr-5">{view?.file.name}</DialogTitle>
            <DialogDescription>{view && formatBytes(view.file.size)}</DialogDescription>
          </DialogHeader>
          {view && (
            <img
              src={view.preview}
              alt={view.file.name}
              className="max-h-[65svh] w-full rounded-lg object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
