// The vertical navigation follows ReUI's free c-stepper-13. The product,
// image selection, option editing and SKU mappings share one in-memory draft.
import { useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CircleAlert, Ellipsis, X } from "lucide-react";
import { Alert, AlertDescription } from "@/components/reui/alert";
import { Badge } from "@/components/reui/badge";
import {
  Stepper,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "@/components/reui/stepper";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { BlockMeta } from "@/data/types";
import type { FileMetadata, FileWithPreview } from "@/hooks/use-file-upload";
import { Identity, Pricing } from "./wizard-product-fields";
import { Gallery } from "./wizard-product-gallery";
import { snapshotPhotos, starterPhotos, useProductGallery } from "./wizard-product-media";
import { sampleProduct, productError, type Product } from "./wizard-product-model";
import { Options } from "./wizard-product-options";
import { Variants } from "./wizard-product-variants";

const steps = [
  ["Product", "Basics", "Name, category, fulfillment and storefront description."],
  ["Images", "Gallery", "Add photos and choose the image for your storefront."],
  ["Options", "Variant system", "Set up the choices customers can make for this product."],
  ["Pricing", "Price mapping", "Set prices, cost and inventory rules."],
  ["Variants", "SKU matrix", "Review each image, SKU, barcode, stock level and price."],
];

type Snapshot = { product: Product; photos: FileMetadata[]; created: boolean };
const starter = { product: sampleProduct, photos: starterPhotos, created: false };

function Preview({
  product,
  files,
  close,
}: {
  product: Product;
  files: FileWithPreview[];
  close: () => void;
}) {
  const image = files.find((file) => file.id === product.primary) ?? files[0];
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className="max-h-[90svh] grid-cols-1 overflow-y-auto [overflow-wrap:anywhere]">
        <DialogHeader>
          <DialogTitle>Product preview</DialogTitle>
          <DialogDescription>
            {product.vendor} · {product.collection}
          </DialogDescription>
        </DialogHeader>
        {image && (
          <img
            src={image.preview}
            alt={product.alt}
            className="max-h-[38svh] w-full rounded-lg object-contain"
          />
        )}
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-lg font-semibold">{product.name || "Untitled product"}</h3>
          <Badge variant="outline">{product.status}</Badge>
        </div>
        <p className="text-muted-foreground">{product.description}</p>
        <p className="font-medium">
          {product.currency} {product.price}
          {product.compare && (
            <s className="ml-3 font-normal text-muted-foreground">{product.compare}</s>
          )}
        </p>
        <p>
          {product.variants.length} variants · {product.fulfillment}
        </p>
        {product.options.map((group) => (
          <div className="flex flex-wrap items-center gap-2" key={group.id}>
            <span className="font-medium">{group.name}</span>
            {group.values.map((value) => (
              <Badge key={value.id} variant="secondary">
                {group.swatches && (
                  <span className="size-2.5 rounded-full" style={{ background: value.color }} />
                )}
                {value.label}
              </Badge>
            ))}
          </div>
        ))}
      </DialogContent>
    </Dialog>
  );
}

function ProductEditor({
  initial,
  close,
  save,
}: {
  initial: Snapshot;
  close: () => void;
  save: (snapshot: Snapshot) => void;
}) {
  const [product, setProduct] = useState(initial.product);
  const upload = useProductGallery(initial.photos);
  const [{ files }] = upload;
  const savedFiles = useRef(files);
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const changed = initial.product !== product || files !== savedFiles.current;
  const props = {
    product,
    update: (patch: Partial<Product>) => {
      setError("");
      setProduct((current) => ({ ...current, ...patch }));
    },
  };

  function focusStep(next: number) {
    setStep(next);
    requestAnimationFrame(() => {
      panel.current?.focus({ preventScroll: true });
      panel.current?.scrollIntoView({ block: "start" });
    });
  }
  function go(next: number) {
    if (saving || next === step) return;
    const issue = next > step ? productError(product, next - 1) : undefined;
    setError(issue?.message ?? "");
    if (issue) return focusStep(issue.step);
    if (next > steps.length) void snapshot(true);
    else focusStep(next);
  }
  async function snapshot(created: boolean) {
    setSaving(true);
    try {
      const photos = await snapshotPhotos(files);
      savedFiles.current = files;
      save({ product, photos, created });
      if (created) close();
    } catch {
      setError("A selected image could not be read. Remove it or choose another image.");
    } finally {
      setSaving(false);
    }
  }
  const last = step === steps.length;
  return (
    <>
      <header className="sticky top-0 z-10 flex min-h-14 items-center gap-1 border-b bg-background px-2 py-2 sm:gap-2 sm:px-6">
        <Button
          aria-label="Close product wizard"
          size="icon"
          variant="ghost"
          disabled={saving}
          onClick={() => (changed ? setConfirm(true) : close())}
        >
          <X />
        </Button>
        <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4" />
        <h1 className="min-w-0 flex-1 truncate pl-1 text-base font-medium">Add Product</h1>
        <div className="hidden items-center sm:flex">
          <Button variant="ghost" onClick={() => setPreview(true)}>
            Preview
          </Button>
          <Button disabled={saving} variant="ghost" onClick={() => snapshot(false)}>
            Save draft
          </Button>
          <Separator orientation="vertical" className="ml-2 mr-1 data-[orientation=vertical]:h-4" />
        </div>
        <div className="sm:hidden">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Product actions">
                <Ellipsis />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setPreview(true)}>Preview</DropdownMenuItem>
              <DropdownMenuItem
                disabled={saving}
                onSelect={() => {
                  void snapshot(false);
                }}
              >
                Save draft
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {step > 1 && (
          <Button
            variant="outline"
            aria-label="Previous"
            disabled={saving}
            onClick={() => go(step - 1)}
            className="max-sm:px-2"
          >
            <ArrowLeft />
            <span className="max-sm:sr-only">Previous</span>
          </Button>
        )}
        <Button disabled={saving} onClick={() => go(step + 1)}>
          {last ? (
            "Create"
          ) : (
            <>
              Next
              <ArrowRight />
            </>
          )}
        </Button>
      </header>
      <div className="mx-auto grid w-full max-w-[62rem] min-w-0 grid-cols-1 items-start gap-6 px-4 py-6 md:grid-cols-[13rem_minmax(0,1fr)] md:py-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <Card className="min-w-0 p-7 md:sticky md:top-20">
          <Stepper
            orientation="vertical"
            value={step}
            onValueChange={go}
            aria-label="Product steps"
            indicators={{ completed: <Check className="size-3.5" /> }}
          >
            <StepperNav className="w-full">
              {steps.map(([label, description], index) => (
                <StepperItem key={label} step={index + 1} className="relative items-start">
                  <StepperTrigger
                    type="button"
                    id={id + "-tab-" + (index + 1)}
                    aria-label={label}
                    aria-controls={id + "-step-" + (index + 1)}
                    className={
                      "h-8 w-full justify-start gap-3 rounded-lg text-left " +
                      (index === 4 ? "" : "mb-7")
                    }
                  >
                    <StepperIndicator className="self-start border data-[state=active]:border-dashed data-[state=active]:border-foreground data-[state=active]:bg-muted data-[state=active]:text-foreground data-[state=inactive]:border-border data-[state=inactive]:bg-card">
                      {index + 1}
                    </StepperIndicator>
                    <div>
                      <StepperTitle>{label}</StepperTitle>
                      <StepperDescription className="mt-0.5 leading-4">
                        {description}
                      </StepperDescription>
                    </div>
                  </StepperTrigger>
                  {index !== 4 && (
                    <StepperSeparator className="absolute top-7 left-3 m-0 -translate-x-1/2 data-[state=completed]:bg-primary group-data-[orientation=vertical]/stepper-nav:h-6" />
                  )}
                </StepperItem>
              ))}
            </StepperNav>
          </Stepper>
        </Card>
        <Card
          ref={panel}
          tabIndex={-1}
          role="tabpanel"
          id={id + "-step-" + step}
          aria-labelledby={id + "-tab-" + step}
          className="min-w-0 scroll-mt-20 gap-6 p-5 outline-none sm:p-6"
        >
          <div className="space-y-1.5">
            <h2 className="text-lg font-medium">{steps[step - 1][0]}</h2>
            <p className="text-muted-foreground">{steps[step - 1][2]}</p>
          </div>
          <Separator />
          {error && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription className="[overflow-wrap:anywhere]">{error}</AlertDescription>
            </Alert>
          )}
          {!changed && !initial.created && initial !== starter && (
            <Alert role="status" variant="success">
              <Check />
              <AlertDescription>Draft saved in this preview.</AlertDescription>
            </Alert>
          )}
          {step === 1 && <Identity {...props} />}
          {step === 2 && <Gallery {...props} upload={upload} />}
          {step === 3 && <Options {...props} />}
          {step === 4 && <Pricing {...props} />}
          {step === 5 && <Variants {...props} files={files} />}
        </Card>
      </div>
      {preview && <Preview product={product} files={files} close={() => setPreview(false)} />}
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard unsaved changes?</AlertDialogTitle>
            <AlertDialogDescription>
              Your last saved version will still be available until you refresh this preview.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction onClick={close}>Discard changes</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default function ProductWizard({ block }: { block: BlockMeta }) {
  const [saved, save] = useState<Snapshot>(starter);
  const [editing, setEditing] = useState(true);
  return (
    <TooltipProvider>
      <section aria-label={block.name} className="min-h-svh min-w-0 bg-muted/30">
        {editing ? (
          <ProductEditor initial={saved} close={() => setEditing(false)} save={save} />
        ) : (
          <div className="grid min-h-svh place-items-center p-4">
            <Card className="w-full min-w-0 max-w-md gap-4 p-6">
              <h1 className="text-lg font-semibold">
                {saved.created
                  ? "Product created"
                  : saved === starter
                    ? "Product wizard closed"
                    : "Draft saved"}
              </h1>
              {saved !== starter && (
                <>
                  <p className="font-medium [overflow-wrap:anywhere]">
                    {saved.product.name || "Untitled product"} · {saved.product.variants.length}{" "}
                    variants
                  </p>
                  <p className="text-muted-foreground">
                    Available in this preview until refresh. No listing was published.
                  </p>
                </>
              )}
              <Button className="self-start" onClick={() => setEditing(true)}>
                {saved.created
                  ? "Edit product"
                  : saved === starter
                    ? "Add Product"
                    : "Resume draft"}
              </Button>
            </Card>
          </div>
        )}
      </section>
    </TooltipProvider>
  );
}
