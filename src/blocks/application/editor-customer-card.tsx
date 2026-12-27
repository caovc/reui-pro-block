// Free ReUI c-card-1 and c-field-1, MIT (c) Keenthemes. The desktop
// label columns share one grid and collapse above their controls on mobile.
import { useEffect, useState, type ReactNode } from "react";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { Hint } from "./wizard-billing-fields";

type Action =
  | { save: () => void | Promise<void>; restore?: () => void; icon?: ReactNode }
  | { cancel: () => void };

type CardProps = {
  name: string;
  title: string;
  description: string;
  badge?: ReactNode;
  children: ReactNode;
  summary?: ReactNode;
  narrowLabel?: boolean;
  action: Action;
  submitLabel: string;
  icon: ReactNode;
  delay: number;
  check: () => boolean;
  receipt: string;
};

export function EntryCard({
  name,
  title,
  description,
  badge,
  children,
  summary,
  narrowLabel,
  action,
  submitLabel,
  icon,
  delay,
  check,
  receipt,
}: CardProps) {
  const [pending, setPending] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);
  const busy = saving || !!pending;

  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(() => {
      setPending("");
      setNotice(pending);
      toast.success(pending);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [delay, pending]);

  async function secondary() {
    if (busy) return;
    setFailed(false);
    if ("cancel" in action) {
      action.cancel();
      setNotice("Changes discarded. The original launch setup has been restored.");
      return;
    }
    setSaving(true);
    try {
      await action.save();
      setNotice("Draft saved in this preview.");
    } catch {
      setFailed(true);
      setNotice("The images could not be saved. Try choosing the files again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <TooltipProvider>
      <section className="reui-reference flex min-h-svh w-full min-w-0 items-center justify-center px-4 py-6 text-sm sm:py-10">
        <form
          autoComplete="off"
          aria-label={name}
          noValidate
          className="w-full min-w-0 max-w-3xl"
          onSubmit={(event) => {
            event.preventDefault();
            if (busy) return;
            setFailed(false);
            setNotice("");
            if (check()) setPending(receipt);
          }}
        >
          <Card className="min-w-0 gap-0 py-0 shadow-none">
            <CardHeader className="items-center gap-x-3 gap-y-0.5 border-b px-5 py-4 sm:px-6">
              <CardTitle role="heading" aria-level={1}>
                {title}
              </CardTitle>
              <CardDescription className="leading-5.5">{description}</CardDescription>
              {badge && <CardAction className="self-center">{badge}</CardAction>}
            </CardHeader>
            <CardContent className="min-w-0 px-5 sm:px-6">
              <fieldset
                disabled={busy}
                inert={busy}
                className={cn(
                  "min-w-0 divide-y divide-dashed",
                  narrowLabel ? "[--entry-label:34%]" : "[--entry-label:36%]",
                )}
              >
                {children}
              </fieldset>
            </CardContent>
            <CardFooter className="flex-wrap justify-end gap-x-4 gap-y-2 border-t bg-muted/40 px-5 py-4 sm:px-6">
              {(notice || ("restore" in action && action.restore)) && (
                <div className="flex min-w-0 basis-full flex-wrap items-center gap-x-3 gap-y-1">
                  {notice && (
                    <div
                      role={failed ? "alert" : "status"}
                      className={cn(
                        "flex min-w-0 flex-1 basis-48 items-start gap-1.5 [overflow-wrap:anywhere]",
                        failed ? "text-destructive" : "text-muted-foreground",
                      )}
                    >
                      {failed ? (
                        <CircleAlert className="mt-0.5 size-4 shrink-0" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                      )}
                      {notice}
                    </div>
                  )}
                  {"restore" in action && action.restore && (
                    <Button
                      type="button"
                      size="sm"
                      variant="link"
                      disabled={busy}
                      onClick={() => {
                        action.restore?.();
                        setFailed(false);
                        setNotice("Saved draft restored.");
                      }}
                    >
                      Restore Draft
                    </Button>
                  )}
                </div>
              )}
              {summary && (
                <div className="mr-auto hidden min-w-0 text-muted-foreground sm:block">
                  {summary}
                </div>
              )}
              <div className="flex max-w-full flex-wrap justify-end gap-2 max-[360px]:gap-1 max-[360px]:[&>button]:px-2 max-[360px]:[&>button>svg]:hidden">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  aria-busy={saving}
                  onClick={secondary}
                >
                  {"save" in action ? (
                    <>{saving ? <Spinner aria-hidden /> : action.icon}Save Draft</>
                  ) : (
                    "Cancel"
                  )}
                </Button>
                <Button type="submit" disabled={busy} aria-busy={!!pending}>
                  {pending ? <Spinner aria-hidden /> : icon}
                  {submitLabel}
                </Button>
              </div>
            </CardFooter>
          </Card>
        </form>
      </section>
    </TooltipProvider>
  );
}

type FieldProps = {
  control?: string;
  title: string;
  error?: string;
  children: ReactNode;
};

export function EntryRow({
  control,
  title,
  description,
  hint,
  error,
  top,
  children,
}: FieldProps & {
  description: string;
  hint?: string;
  top?: boolean;
}) {
  return (
    <Field
      data-invalid={!!error}
      className={cn(
        "grid min-w-0 grid-cols-1 gap-3 py-4 sm:grid-cols-[var(--entry-label)_minmax(0,1fr)] sm:gap-6",
        !top && "sm:items-center",
      )}
    >
      <FieldContent className="min-w-0 gap-0.5">
        <div className="flex items-center gap-2">
          {control ? (
            <FieldLabel htmlFor={control} className="text-sm leading-5">
              {title}
            </FieldLabel>
          ) : (
            <FieldTitle className="text-sm leading-5">{title}</FieldTitle>
          )}
          {hint && <Hint name={title + " details"} detail={hint} />}
        </div>
        <FieldDescription className="text-sm leading-5.5">{description}</FieldDescription>
      </FieldContent>
      <div className="min-w-0">
        {children}
        {error && (
          <FieldError id={control + "-error"} className="mt-1">
            {error}
          </FieldError>
        )}
      </div>
    </Field>
  );
}

export function EntryField({ control, title, error, children }: FieldProps) {
  return (
    <Field data-invalid={!!error} className="min-w-0">
      <FieldLabel htmlFor={control}>{title}</FieldLabel>
      {children}
      {error && <FieldError id={control + "-error"}>{error}</FieldError>}
    </Field>
  );
}
