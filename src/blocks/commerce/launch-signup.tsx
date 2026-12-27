import { useId, useRef, useState } from "react";
import { ArrowRight, AtSign, CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";

// The free c-input-group-20 label and addon composition stays a native
// email field. The local success state stores no address.
export function PreviewSignup() {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [joined, setJoined] = useState(false);
  return joined ? (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <p role="status" className="flex items-center gap-2">
        <CircleCheck className="size-4 shrink-0 text-emerald-500" />
        You’re on the list in this demo.
      </p>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          setJoined(false);
          requestAnimationFrame(() => field.current?.focus());
        }}
      >
        Undo
      </Button>
    </div>
  ) : (
    <form
      className="w-full max-w-80"
      aria-label="Join the preview"
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault();
        setJoined(true);
      }}
    >
      <div className="flex items-center gap-2">
        <Field className="min-w-0 flex-1 gap-0">
          <FieldLabel htmlFor={id} className="sr-only">
            Work email address
          </FieldLabel>
          <InputGroup>
            <InputGroupInput
              ref={field}
              id={id}
              type="email"
              required
              placeholder="Email"
              aria-invalid={Boolean(error)}
              aria-describedby={id + "-help"}
              onInvalid={(event) => {
                event.preventDefault();
                setError("Enter a valid example email address.");
                event.currentTarget.focus();
              }}
              onInput={() => setError("")}
            />
            <InputGroupAddon>
              <AtSign className="size-3.5" aria-hidden="true" />
            </InputGroupAddon>
          </InputGroup>
        </Field>
        <Button type="submit">
          Join
          <ArrowRight data-icon="inline-end" />
        </Button>
      </div>
      {error ? (
        <FieldError className="mt-2" id={id + "-help"}>
          {error}
        </FieldError>
      ) : (
        <p id={id + "-help"} className="sr-only">
          Use a sample email. Nothing is saved or sent.
        </p>
      )}
    </form>
  );
}

export function CloudProof() {
  return (
    <ul className="grid gap-3 text-muted-foreground">
      {["Cloud deployment", "Team permissions"].map((point) => (
        <li className="flex items-center gap-2" key={point}>
          <CircleCheck className="size-4" />
          {point}
        </li>
      ))}
    </ul>
  );
}
