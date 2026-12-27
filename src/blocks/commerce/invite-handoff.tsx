import { useId, useRef, useState } from "react";
import { BrandMark } from "@/components/brand-mark";
import { Badge } from "@/components/reui/badge";
import { CodeBlockCopyButton } from "@/components/reui/code-block/code-block";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { BlockProps } from "@/data/types";
import { demoAvatar } from "@/lib/demo-artwork";
import cursor from "../application/assets/card-extended/cursor.svg";
import sam from "../application/shells/assets/portrait-0.jpg";
import elle from "../application/shells/assets/portrait-1.jpg";
import teo from "../application/shells/assets/portrait-2.jpg";
import nora from "../application/shells/assets/portrait-3.jpg";
import micah from "../application/shells/assets/portrait-4.jpg";
import aria from "../application/shells/assets/portrait-5.jpg";
import figma from "./assets/invite/figma.svg";
import { StartButton } from "./callout-actions";
import { DemoConsole } from "./demo-console";
import "../reference.css";

const builders = [
  ["Sam Chen", sam],
  ["Elle Rivera", elle],
  ["Miles Silva", demoAvatar("Miles Silva")],
  ["Nora Vidal", nora],
  ["Teo Park", teo],
  ["Sim Quinn", demoAvatar("Sim Quinn")],
  ["Aria Jones", aria],
  ["Micah Roe", micah],
  ["Eli Wells", demoAvatar("Eli Wells")],
];

const designViews = [
  ["Revenue", "revenue"],
  ["Team", "people"],
  ["Security", "security"],
];

function DesignPreview() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" size="lg" variant="outline">
          <span
            aria-hidden="true"
            className="size-4 bg-[conic-gradient(from_170deg,#00c883_0_25%,#f24e1e_25%_48%,#a259ff_48%_75%,#19aaff_75%)]"
            style={{ maskImage: "url(" + JSON.stringify(figma) + ")", maskSize: "contain" }}
          />
          Preview in Figma
        </Button>
      </DialogTrigger>
      <DialogContent className="reui-reference max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Preview in Figma</DialogTitle>
          <DialogDescription>
            Try the interactive frames in this local design preview. Figma stays closed.
          </DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="revenue" className="min-w-0">
          <TabsList aria-label="Design frames" className="max-[380px]:w-full">
            {designViews.map(([label, value]) => (
              <TabsTrigger
                key={value}
                value={value}
                className="max-[380px]:flex-auto max-[380px]:px-1! max-[380px]:text-xs"
              >
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          {designViews.map(([, value]) => (
            <TabsContent
              key={value}
              value={value}
              className="mt-2 min-w-0 [&_.grid-cols-3]:max-sm:grid-cols-1 [&_.mb-4.flex]:max-sm:flex-wrap"
            >
              <DemoConsole kind={value} />
            </TabsContent>
          ))}
        </Tabs>
        <StartButton prompt="Your next chapter starts here">Use this design</StartButton>
      </DialogContent>
    </Dialog>
  );
}

const initialPrompt =
  "Build a responsive workspace overview using the local Bricklane components. Include weekly revenue, active users and recent activity. Check keyboard navigation and mobile layout.";

function CursorBrief() {
  const id = useId();
  const editor = useRef<HTMLTextAreaElement>(null);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [message, setMessage] = useState("");
  const manual = () => {
    setMessage("Select the brief and copy it manually.");
    editor.current?.focus();
    editor.current?.select();
  };
  return (
    <>
      <Field>
        <div className="flex items-center justify-between gap-2">
          <FieldLabel htmlFor={id}>Project brief</FieldLabel>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setMessage("");
                setPrompt(initialPrompt);
                editor.current?.focus();
              }}
            >
              Reset
            </Button>
            <CodeBlockCopyButton
              key={prompt}
              position="inline"
              value={prompt}
              disabled={!prompt.trim()}
              labels={{ copy: "Copy brief", copied: "Brief copied" }}
              onClickCapture={() => {
                if (!navigator.clipboard?.writeText) manual();
              }}
              onCopy={() => setMessage("Brief copied. Paste it into your local editor.")}
              onCopyError={manual}
            />
          </div>
        </div>
        <Textarea
          ref={editor}
          id={id}
          className="min-h-40"
          value={prompt}
          onChange={(event) => {
            setMessage("");
            setPrompt(event.target.value);
          }}
        />
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      </Field>
      <StartButton prompt="Your next chapter starts here">Get Started</StartButton>
    </>
  );
}

export default function ToolHandoff({ block }: BlockProps) {
  return (
    <section
      aria-label={block.name}
      className="reui-reference flex w-full flex-col items-center gap-6 px-5.5 py-12 text-center"
    >
      <Badge radius="full" size="xl" variant="outline" className="h-7 gap-1.5 text-sm">
        <BrandMark outlined className="size-3.5" />
        Ready to Build?
      </Badge>
      <h2 className="text-3xl leading-10 font-semibold text-balance lg:text-4xl">
        Start Building Faster
      </h2>
      <p className="max-w-[38rem] text-sm text-balance text-muted-foreground">
        Everything you need to build polished interfaces with Bricklane, from reusable components
        and templates to MCP tools and Agent Skills for AI workflows.
      </p>
      <AvatarGroup aria-label="Example builders" className="-space-x-2">
        {builders.map(([name, image]) => (
          <Avatar key={name}>
            <AvatarImage src={image} alt={name} />
            <AvatarFallback>
              {name
                .split(" ")
                .map((part) => part[0])
                .join("")}
            </AvatarFallback>
          </Avatar>
        ))}
      </AvatarGroup>
      <div className="flex flex-wrap justify-center gap-2">
        <DesignPreview />
        <Dialog>
          <DialogTrigger asChild>
            <Button type="button" size="lg">
              <img
                src={cursor}
                alt=""
                width={16}
                height={16}
                className="brightness-0 invert dark:invert-0"
              />
              Start with Cursor
            </Button>
          </DialogTrigger>
          <DialogContent className="reui-reference max-h-[calc(100dvh-2rem)] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Start with Cursor</DialogTitle>
              <DialogDescription>
                Edit the example brief, then copy it to your editor. Nothing is sent to Cursor.
              </DialogDescription>
            </DialogHeader>
            <CursorBrief />
          </DialogContent>
        </Dialog>
      </div>
    </section>
  );
}
