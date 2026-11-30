import { useId, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Boxes,
  ChartNoAxesCombined,
  KeyRound,
  ShoppingBag,
  Store,
  Users,
} from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { FormDivider, OAuthIcon } from "@/blocks/application/auth-shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import "./merchant-auth.css";

export type MerchantEntry = { email?: string; chainName?: string };
const emailError = (email: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? "" : "Enter a valid work email address.";
const planningTeams = [
  { Icon: ShoppingBag, name: "Buying" },
  { Icon: Boxes, name: "Stock" },
  { Icon: Store, name: "Stores" },
  { Icon: Users, name: "Teams" },
  { Icon: ChartNoAxesCombined, name: "Finance" },
];

function MerchantPolicy({ privacy = false }: { privacy?: boolean }) {
  const title = privacy ? "Privacy Policy" : "Terms of Service";
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="link"
          className="merchant-auth-policy h-auto min-h-0 min-w-0 rounded-none p-0 text-[length:inherit] leading-[inherit] font-normal tracking-normal normal-case"
        >
          {title}
        </Button>
      </DialogTrigger>
      <DialogContent className="merchant-auth-information">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {privacy
              ? "Your work email is used within this local demo. Preferences are saved on this device, and the planning records belong to the current demo session."
              : "Bricklane is an independent interactive planning demo. You can explore its original sample records and make local changes without creating an external account."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button>Got it</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MerchantChainForm({
  email,
  onCreate,
}: {
  email: string;
  onCreate: (entry: MerchantEntry) => void;
}) {
  const id = useId();
  const [name, setName] = useState("");
  const [workEmail, setWorkEmail] = useState(email);
  const [problem, setProblem] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setProblem("Enter a retail chain name.");
      nameRef.current?.focus();
      return;
    }
    const invalidEmail = emailError(workEmail);
    if (invalidEmail) {
      setProblem(invalidEmail);
      emailRef.current?.focus();
      return;
    }
    try {
      onCreate({ email: workEmail.trim(), chainName: name.trim() });
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "The retail chain could not be added.");
    }
  }
  return (
    <form onSubmit={submit} noValidate className="merchant-auth-chain-form">
      <DialogHeader>
        <DialogTitle>Add a retail chain</DialogTitle>
        <DialogDescription>
          Start a local planning workspace for your retail team.
        </DialogDescription>
      </DialogHeader>
      <Field>
        <FieldLabel htmlFor={`${id}-name`}>Retail chain name</FieldLabel>
        <Input
          id={`${id}-name`}
          ref={nameRef}
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          autoComplete="organization"
          placeholder="Linden Market"
        />
      </Field>
      <Field>
        <FieldLabel htmlFor={`${id}-email`}>Work email</FieldLabel>
        <Input
          id={`${id}-email`}
          ref={emailRef}
          type="email"
          value={workEmail}
          onChange={(event) => setWorkEmail(event.target.value)}
          autoComplete="email"
        />
      </Field>
      {problem && <FieldError role="alert">{problem}</FieldError>}
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline" type="button">
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit">
          Add chain <ArrowRight />
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Observed Merchant auth composition using the actual free ReUI controls. */
export function MerchantAuth({
  email: initialEmail,
  href,
  onContinue,
}: {
  email: string;
  href: (path: string) => string;
  onContinue: (entry: MerchantEntry) => void;
}) {
  const id = useId();
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  function submit(event: FormEvent) {
    event.preventDefault();
    const invalid = emailError(email);
    setError(invalid);
    if (invalid) emailRef.current?.focus();
    else onContinue({ email: email.trim() });
  }
  return (
    <div className="merchant-auth" data-merchant-auth>
      <header className="merchant-auth-header">
        <a href={href("/auth")} className="merchant-auth-brand" aria-label="Bricklane planning">
          <BrandMark />
          <span>Bricklane</span>
        </a>
        <div className="merchant-auth-new-chain">
          <span>New to Bricklane?</span>
          <Dialog open={adding} onOpenChange={setAdding}>
            <DialogTrigger asChild>
              <Button variant="link">Add a retail chain</Button>
            </DialogTrigger>
            <DialogContent className="merchant-auth-information">
              {adding && (
                <MerchantChainForm
                  email={email}
                  onCreate={(entry) => {
                    onContinue(entry);
                    setAdding(false);
                  }}
                />
              )}
            </DialogContent>
          </Dialog>
        </div>
      </header>
      <main className="merchant-auth-main">
        <div className="merchant-auth-content">
          <div className="merchant-auth-heading">
            <h1>Back to planning.</h1>
            <p>Sign in to pick up your plans, orders, and markdowns across every store.</p>
          </div>
          <div className="merchant-auth-providers">
            {(["Google", "GitHub"] as const).map((provider) => (
              <Button key={provider} variant="outline" onClick={() => onContinue({})}>
                <OAuthIcon provider={provider} />
                Continue with {provider}
              </Button>
            ))}
            <Button variant="outline" onClick={() => onContinue({})}>
              <KeyRound />
              Use Single Sign-On
            </Button>
          </div>
          <div className="merchant-auth-divider">
            <FormDivider />
          </div>
          <form onSubmit={submit} noValidate className="merchant-auth-email-form">
            <Field data-invalid={!!error}>
              <FieldLabel htmlFor={id}>Work email</FieldLabel>
              <Input
                id={id}
                ref={emailRef}
                type="email"
                placeholder="you@company.com"
                autoComplete="email"
                value={email}
                aria-invalid={!!error}
                aria-describedby={error ? `${id}-error` : undefined}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                }}
              />
              {error && (
                <FieldError id={`${id}-error`} role="alert">
                  {error}
                </FieldError>
              )}
            </Field>
            <Button type="submit">
              Continue <ArrowRight />
            </Button>
          </form>
          <p className="merchant-auth-terms">
            By continuing, you agree to Bricklane's <MerchantPolicy /> and{" "}
            <MerchantPolicy privacy />.
          </p>
          <p className="merchant-auth-demo">Explore the local demo with any email address.</p>
        </div>
      </main>
      <footer className="merchant-auth-footer">
        <p>One plan for every part of your retail team.</p>
        <ul aria-label="Retail planning teams">
          {planningTeams.map(({ Icon, name }) => (
            <li key={name}>
              <Icon />
              <span>{name}</span>
            </li>
          ))}
        </ul>
      </footer>
    </div>
  );
}
