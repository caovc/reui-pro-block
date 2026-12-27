import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Badge } from "@/components/reui/badge";
import { Rating } from "@/components/reui/rating";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { StartButton } from "./callout-actions";
import { Docs, Registry } from "./explainer-resources";
import { LaunchZoom } from "./launch-console-dialog";

export type LaunchKind = "request" | "docs" | "registry" | "console" | "plans" | "connect";

type ActionProps = Pick<
  ComponentProps<typeof Button>,
  "children" | "variant" | "size" | "className" | "title"
> & {
  kind?: LaunchKind;
};

const plans = [
  ["Starter", "One project with the component library."],
  ["Studio", "Shared blocks and review tools for a team."],
];

const services = [
  ["Registry", "Look up sample blocks by name."],
  ["Docs", "Read the local component reference."],
];

function SetupChoice({ connect }: { connect: boolean }) {
  const id = useId();
  const options = connect ? services : plans;
  const [choice, setChoice] = useState(options[0][0]);
  const [saved, setSaved] = useState<string | null>(null);
  return (
    <>
      <RadioGroup
        aria-label={connect ? "Demo source" : "Plan"}
        value={choice}
        onValueChange={setChoice}
      >
        {options.map(([label, description], i) => (
          <Field
            key={label}
            orientation="horizontal"
            className="items-start gap-3 rounded-xl border p-3"
          >
            <RadioGroupItem value={label} id={id + i} className="mt-0.5" />
            <FieldLabel htmlFor={id + i} className="grid flex-1 gap-1">
              <span>{label}</span>
              <span className="font-normal text-muted-foreground">{description}</span>
            </FieldLabel>
          </Field>
        ))}
      </RadioGroup>
      {saved && (
        <p role="status" className="rounded-lg border bg-muted p-3">
          {connect ? saved + " connected in this preview." : saved + " selected for this preview."}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button disabled={choice === saved} onClick={() => setSaved(choice)}>
          {connect ? "Connect demo" : "Select plan"}
        </Button>
        {saved && (
          <Button variant="outline" onClick={() => setSaved(null)}>
            {connect ? "Disconnect" : "Undo selection"}
          </Button>
        )}
      </div>
      {saved && <StartButton>Start building</StartButton>}
    </>
  );
}

export function LaunchAction({
  kind = "request",
  size = "lg",
  title,
  children,
  ...props
}: ActionProps) {
  if (kind === "request")
    return (
      <StartButton prompt={title} size={size} {...props}>
        {children}
      </StartButton>
    );
  const trigger = (
    <Button type="button" size={size} {...props}>
      {children}
    </Button>
  );
  if (kind === "docs") return <Docs trigger={trigger} />;
  if (kind === "registry") return <Registry trigger={trigger} />;
  if (kind === "console") return <LaunchZoom trigger={trigger} />;
  const connect = kind === "connect";
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="reui-reference max-h-[88dvh] overflow-y-auto">
        <DialogHeader className="pe-6">
          <DialogTitle>{title ?? (connect ? "Connect MCP" : "Compare plans")}</DialogTitle>
          <DialogDescription>
            {connect
              ? "Choose a sample source. No accounts or credentials are used."
              : "Preview a plan without placing an order or entering payment details."}
          </DialogDescription>
        </DialogHeader>
        <SetupChoice connect={connect} />
      </DialogContent>
    </Dialog>
  );
}

export function LaunchActions({
  primary,
  secondary,
  primaryKind = "request",
  secondaryKind = "registry",
  className,
  primaryClassName,
  secondaryClassName,
}: {
  primary: ReactNode;
  secondary?: ReactNode;
  primaryKind?: LaunchKind;
  secondaryKind?: LaunchKind;
  className?: string;
  primaryClassName?: string;
  secondaryClassName?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-2.5", className)}>
      <LaunchAction kind={primaryKind} className={primaryClassName}>
        {primary}
      </LaunchAction>
      {secondary && (
        <LaunchAction
          kind={secondaryKind}
          variant="outline"
          className={cn("shadow-none", secondaryClassName)}
        >
          {secondary}
        </LaunchAction>
      )}
    </div>
  );
}

const reviews = [
  {
    name: "Erin Walker",
    rating: 5,
    feedback: "We could try the entire order queue before connecting our own records.",
  },
  {
    name: "Alex Ross",
    rating: 4,
    feedback: "The labels and keyboard examples helped us review a new team calendar.",
  },
  {
    name: "Jamie Morris",
    rating: 4,
    feedback: "I started with the dashboard and changed the columns to suit our weekly report.",
  },
  {
    name: "Jules Perry",
    rating: 5,
    feedback: "The phone preview caught a long product name before we shared the screen.",
  },
];
const average = reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length;

export function LaunchRating({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("grid w-fit gap-1.5", className)}>
      <Rating
        rating={average}
        size="sm"
        className="gap-0"
        role="img"
        aria-label={average + " out of 5 stars"}
      />
      <div
        className={cn(
          "flex flex-wrap items-center gap-1 font-medium",
          compact ? "text-xs" : "text-sm",
        )}
      >
        <span>
          {average} · {reviews.length} ratings
        </span>
        <Dialog>
          <DialogTrigger asChild>
            <Button
              variant="link"
              className="h-auto p-0 text-[inherit] text-muted-foreground underline underline-offset-4"
            >
              {reviews.length} reviews
            </Button>
          </DialogTrigger>
          <DialogContent className="reui-reference max-h-[85dvh] overflow-y-auto">
            <DialogHeader className="pe-6">
              <DialogTitle>Sample reviews</DialogTitle>
              <DialogDescription>
                These four example reviews illustrate the rating display.
              </DialogDescription>
            </DialogHeader>
            <ul className="divide-y">
              {reviews.map(({ name, rating, feedback }) => (
                <Item key={name} asChild className="flex-nowrap rounded-none border-0 px-0">
                  <li>
                    <ItemMedia>
                      <Avatar>
                        <AvatarFallback>
                          {name
                            .split(" ")
                            .map((part) => part[0])
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle>
                        {name}
                        <Badge variant="outline">{rating}/5</Badge>
                      </ItemTitle>
                      <ItemDescription className="line-clamp-none">{feedback}</ItemDescription>
                    </ItemContent>
                  </li>
                </Item>
              ))}
            </ul>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
