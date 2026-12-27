import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "@/components/ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Rating } from "@/components/reui/rating";
import { demoAvatar } from "@/lib/demo-artwork";
import { cn } from "@/lib/utils";

export function HistoryHeading({ title, description }: { title: string; description?: string }) {
  return (
    <header className="space-y-1">
      <h1 className="text-xl font-semibold">{title}</h1>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
    </header>
  );
}

export function HistoryAvatar({
  name,
  className,
  initialsOnly = false,
}: {
  name: string;
  className?: string;
  initialsOnly?: boolean;
}) {
  return (
    <Avatar title={name} className={cn("size-5", className)}>
      {!initialsOnly && <AvatarImage src={demoAvatar(name)} alt={name} />}
      <AvatarFallback className="text-[10px]">
        {name
          .split(" ")
          .map((part) => part[0])
          .join("")}
      </AvatarFallback>
    </Avatar>
  );
}

export function Participants({
  names,
  visible = 2,
  initialsOnly = false,
}: {
  names: readonly string[];
  visible?: number;
  initialsOnly?: boolean;
}) {
  const others = names.slice(visible);
  return (
    <AvatarGroup className="-space-x-1">
      {names.slice(0, visible).map((name) => (
        <HistoryAvatar key={name} name={name} className="size-6" initialsOnly={initialsOnly} />
      ))}
      {others.length > 0 && (
        <Popover>
          <PopoverTrigger
            aria-label={others.length + " more: " + others.join(", ")}
            className="relative size-6 rounded-full border bg-background text-[11px] font-medium text-muted-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            +{others.length}
          </PopoverTrigger>
          <PopoverContent
            align="start"
            aria-label="Other participants"
            className="max-h-[min(22rem,65dvh)] w-44 overflow-y-auto"
          >
            {others.map((name) => (
              <div key={name} className="flex items-center gap-2 text-xs">
                <HistoryAvatar name={name} initialsOnly={initialsOnly} />
                <span className="min-w-0 wrap-anywhere">{name}</span>
              </div>
            ))}
          </PopoverContent>
        </Popover>
      )}
    </AvatarGroup>
  );
}

export function Score({ value }: { value: number }) {
  return (
    <Rating
      className="gap-0 [&>span:last-child]:ms-2"
      rating={value}
      role="img"
      aria-label={value.toFixed(1) + " out of 5"}
      size="sm"
      showValue
    />
  );
}
