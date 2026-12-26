import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Bell, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Metric, More, SearchInput, SmallTabs, Team, Brand, toast } from "./shared";
import type { BlockProps } from "@/data/types";
export function NavBlock({ block }: BlockProps) {
  const [tab, setTab] = useState("Overview");
  const [search, setSearch] = useState("");
  const [published, setPublished] = useState(false);
  return (
    <div className="flex min-h-[300px] flex-col bg-muted/20">
      <nav className="flex flex-wrap items-center justify-between gap-4 border-b bg-background px-6 py-4">
        <div className="flex items-center gap-5">
          <Brand />
          <Separator orientation="vertical" className="h-5" />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                {block.name.includes("Repo") ? "acme / web-app" : "Acme Workspace"}
                <ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Switch workspace</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                {["Acme Workspace", "Personal workspace", "Create workspace"].map((w) => (
                  <DropdownMenuItem key={w} onSelect={() => toast(`Switched to ${w}`)}>
                    {w}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="flex items-center gap-2">
          {/Search|Developer|Marketplace/.test(block.name) && (
            <div className="hidden md:block">
              <SearchInput value={search} onChange={setSearch} placeholder="Search workspace…" />
            </div>
          )}
          <Team />
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Notifications"
            onClick={() =>
              toast("You’re all caught up", {
                description: "No new notifications.",
              })
            }
          >
            <Bell />
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setPublished(!published);
              toast.success(published ? "Draft saved" : "Changes published");
            }}
          >
            {/Editor|Publish|Workflow/.test(block.name)
              ? published
                ? "Published"
                : "Publish"
              : "Share"}
          </Button>
          <Avatar className="size-8">
            <AvatarFallback>AM</AvatarFallback>
          </Avatar>
        </div>
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b bg-background px-6 py-3">
        <div className="flex gap-2">
          {["Overview", "Projects", "Activity", "Settings"].map((t) => (
            <Button
              variant={tab === t ? "secondary" : "ghost"}
              size="sm"
              key={t}
              onClick={() => setTab(t)}
            >
              {t}
            </Button>
          ))}
        </div>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="size-1.5 rounded-full bg-current" />
          All changes saved
        </span>
      </div>
      <div className="flex flex-1 items-center justify-center p-8 text-sm text-muted-foreground">
        {search ? `Searching for “${search}”` : `${tab} workspace`}
      </div>
    </div>
  );
}
export function StatsBlock({ block }: BlockProps) {
  const [period, setPeriod] = useState("Monthly");
  const quota = /Usage|Quota|Capacity|Progress|Compliance|Allocation/.test(block.name);
  const wallet = /Wallet/.test(block.name);
  return (
    <div className="mx-auto flex min-h-[360px] max-w-6xl flex-col justify-center gap-6 p-6 md:p-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">{block.name}</h2>
        <SmallTabs items={["Weekly", "Monthly", "Yearly"]} value={period} onChange={setPeriod} />
      </div>
      {quota ? (
        <div className="grid gap-5 md:grid-cols-3">
          {["API requests", "Storage capacity", "Active seats"].map((t, i) => (
            <Card key={t} className="shadow-none">
              <CardHeader className="flex flex-row justify-between">
                <CardTitle className="text-sm font-medium">{t}</CardTitle>
                <More />
              </CardHeader>
              <CardContent>
                <div className="mb-4 flex items-end justify-between">
                  <p className="text-3xl font-semibold">
                    {[72, 48, 86][i]}
                    <span className="text-sm font-normal text-muted-foreground">%</span>
                  </p>
                  <Badge variant="outline">
                    {[7200, 48, 86][i]} / {[10000, 100, 100][i]}
                  </Badge>
                </div>
                <Progress value={[72, 48, 86][i]} />
                <p className="mt-3 text-xs text-muted-foreground">Resets on November 1, 2026</p>
              </CardContent>
              <CardFooter>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() => toast("Usage report opened")}
                >
                  View usage
                  <ArrowUpRight />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : wallet ? (
        <Card className="max-w-xl shadow-none">
          <CardHeader>
            <CardDescription>Available balance</CardDescription>
            <CardTitle className="text-4xl">
              $24,580.00 <span className="text-sm font-normal text-muted-foreground">USD</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-6">
            <div className="rounded-lg bg-muted p-4">
              <ArrowDownLeft className="mb-2 size-4" />
              <p className="text-xs text-muted-foreground">Income</p>
              <p className="mt-1 text-lg font-semibold">$8,420.00</p>
            </div>
            <div className="rounded-lg bg-muted p-4">
              <ArrowUpRight className="mb-2 size-4" />
              <p className="text-xs text-muted-foreground">Expenses</p>
              <p className="mt-1 text-lg font-semibold">$3,280.00</p>
            </div>
          </CardContent>
          <CardFooter className="gap-2">
            <Button className="flex-1" onClick={() => toast("Transfer selected")}>
              Send money
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => toast("Transaction history opened")}
            >
              View transactions
            </Button>
          </CardFooter>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {["Total revenue", "Active subscribers", "New customers", "Growth rate"].map((t, i) => (
            <Metric
              key={t}
              title={t}
              value={["$48,295", "2,420", "1,210", "18.4%"][i]}
              index={i + block.index}
            />
          ))}
        </div>
      )}
    </div>
  );
}
