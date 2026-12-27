import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, CircleCheck, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { cn } from "@/lib/utils";
import { reviewAddress } from "../application/editor-member-model";

export function Signup({
  brief = false,
  release = false,
  className,
  buttonClassName,
}: {
  brief?: boolean;
  release?: boolean;
  className?: string;
  buttonClassName?: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const status = useRef<HTMLParagraphElement>(null);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);
  const label = brief ? "Work Email" : "Email address";
  const options = {
    id,
    ref: input,
    required: true,
    autoComplete: "email",
    type: "email",
    placeholder: release ? "Email" : brief ? "team@company.com" : "you@yourcompany.com",
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? id + "-error" : undefined,
    onChange: () => setError(undefined),
  };

  useEffect(() => {
    if (done) status.current?.focus();
  }, [done]);

  if (done)
    return (
      <p
        ref={status}
        tabIndex={-1}
        role="status"
        className={cn(
          "w-full max-w-md rounded-lg border bg-background p-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring",
          release && "max-w-xs",
        )}
      >
        <CircleCheck className="me-1.5 inline size-4 text-success" aria-hidden="true" />
        {release
          ? "You’re on the list. Look for the next issue on Thursday."
          : brief
            ? "Your brief request is saved."
            : "You’re on the list. We’ll keep you in the loop."}
        <span className="mt-1 block text-xs text-muted-foreground">
          Local preview only. No email was sent.
        </span>
      </p>
    );

  return (
    <form
      noValidate
      className={cn(
        "flex w-full max-w-md flex-col gap-2 sm:flex-row sm:items-start",
        release && "items-start sm:max-w-xs",
        className,
      )}
      onSubmit={(event) => {
        event.preventDefault();
        const field = input.current;
        if (!field) return;
        const result = reviewAddress(field.value);
        if (result.error || !field.validity.valid) {
          setError("Enter a valid email address.");
          field.focus();
          return;
        }
        setDone(true);
      }}
    >
      <Field className="min-w-0 gap-1.5 sm:flex-1" data-invalid={!!error}>
        <FieldLabel className="sr-only" htmlFor={id}>
          {label}
        </FieldLabel>
        {brief ? (
          <Input {...options} className="bg-background shadow-xs" />
        ) : (
          <InputGroup>
            <InputGroupInput {...options} />
            <InputGroupAddon>
              {release ? <span aria-hidden="true">@</span> : <Mail aria-hidden="true" />}
            </InputGroupAddon>
          </InputGroup>
        )}
        {error && (
          <FieldError id={id + "-error"} className="text-start">
            {error}
          </FieldError>
        )}
      </Field>
      <Button type="submit" className={buttonClassName}>
        {release ? "Join" : brief ? "Request Brief" : "Subscribe"}
        <ArrowRight data-icon="inline-end" aria-hidden="true" />
      </Button>
    </form>
  );
}
