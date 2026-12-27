import { Mail } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "@/components/ui/avatar";
import type { BlockProps } from "@/data/types";
import { demoAvatar } from "@/lib/demo-artwork";
import { Signup } from "./callout-signup";

const readers = ["Ada Cruz", "Milo Reed", "Jas Tan", "Sara Patel", "Di Rossi"];

export default function Newsletter({ block }: BlockProps) {
  return (
    <section
      aria-label={block.name}
      className="reui-reference flex min-h-dvh w-full items-center justify-center px-6 py-12 min-[360px]:px-10"
    >
      <div className="flex w-full max-w-xl flex-col items-center gap-7 text-center">
        <Badge variant="secondary" size="lg">
          <Mail aria-hidden="true" /> Free Weekly
          <span className="size-1 rounded-full bg-foreground/20" aria-hidden="true" /> 5 Min Read
        </Badge>
        <h2 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          Field Notes For <span className="block">People Who Ship</span>
        </h2>
        <p className="max-w-lg text-base text-balance text-muted-foreground sm:text-lg">
          Honest write-ups from founders, designers, and engineers building things that matter. One
          short read, every Sunday.
        </p>
        <Signup />
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <AvatarGroup className="shrink-0 -space-x-1.5">
            {readers.map((name) => (
              <Avatar key={name} size="sm">
                <AvatarImage src={demoAvatar(name)} alt={name} />
                <AvatarFallback>
                  {name
                    .split(" ")
                    .map((word) => word[0])
                    .join("")}
                </AvatarFallback>
              </Avatar>
            ))}
          </AvatarGroup>
          <p>
            Joined by <strong className="font-semibold text-foreground">1,247</strong> builders this
            week.
          </p>
        </div>
      </div>
    </section>
  );
}
