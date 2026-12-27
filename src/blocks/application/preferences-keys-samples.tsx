// ReUI c-code-block-1 with a selectable demonstration language. Each snippet
// is plain example text, never evaluated and never populated from the key table.
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@/components/reui/code-block/code-block";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { languages, sampleFor, topics, type SampleLanguage } from "./preferences-keys-data";

export function QuickStart() {
  const [language, setLanguage] = useState<SampleLanguage>("TypeScript");
  const [message, setMessage] = useState("");
  const failed = () => setMessage("Select the example to copy it manually.");
  return (
    <Tabs defaultValue="Events" className="min-w-0 gap-3" onValueChange={() => setMessage("")}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold tracking-tight">Quick Start</h2>
        <div className="-m-1 min-w-0 overflow-x-auto p-1 [scrollbar-width:none]">
          <TabsList aria-label="Quick Start examples">
            {topics.map((name) => (
              <TabsTrigger key={name} value={name}>
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </div>
      {topics.map((topic) => {
        const example = sampleFor(language, topic);
        return (
          <TabsContent key={topic} value={topic} className="min-w-0">
            <CodeBlock
              code={example.code}
              label={example.filename}
              highlight={false}
              language={language.toLowerCase()}
              className="min-w-0 rounded-lg bg-background"
            >
              <CodeBlockHeader className="min-w-0 gap-1">
                <CodeBlockTitle className="me-auto min-w-0 truncate" title={example.filename}>
                  {example.filename}
                </CodeBlockTitle>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      aria-label={"Sample language, " + language}
                    >
                      {language}
                      <ChevronDown className="size-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="reui-reference w-32">
                    <DropdownMenuRadioGroup
                      value={language}
                      onValueChange={(value) => {
                        const next = languages.find((item) => item === value);
                        if (next) {
                          setLanguage(next);
                          setMessage("");
                        }
                      }}
                    >
                      {languages.map((option) => (
                        <DropdownMenuRadioItem key={option} value={option}>
                          {option}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                <CodeBlockCopyButton
                  key={example.filename}
                  position="inline"
                  labels={{ copy: "Copy code" }}
                  value={example.code}
                  onCopy={() => setMessage("Copied " + example.filename + ".")}
                  onClickCapture={() => {
                    if (!navigator.clipboard?.writeText) failed();
                  }}
                  onCopyError={failed}
                />
              </CodeBlockHeader>
              <div className="min-w-0 overflow-auto [scrollbar-width:thin]">
                <CodeBlockContent preserveLineBreaks />
              </div>
            </CodeBlock>
          </TabsContent>
        );
      })}
      {message && (
        <span role="status" className="text-sm text-muted-foreground">
          {message}
        </span>
      )}
    </Tabs>
  );
}
