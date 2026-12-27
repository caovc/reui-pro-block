// Five non-interactive app illustrations. ReUI cards and item rows inherit
// the active theme. No external app screens or customer details are loaded.
import {
  BarChart3,
  Bell,
  Box,
  ChevronDown,
  Folder,
  Home,
  Inbox,
  MessageSquare,
  MoreHorizontal,
  Settings,
  ShoppingCart,
  Users,
} from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { IconTile } from "@/components/reui/icon-tile";
import { Card } from "@/components/ui/card";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";

import type { Product } from "./maker-products";

const navIcons = [Home, Box, ShoppingCart, Users, MessageSquare, BarChart3, Settings];
const tones = [
  "bg-violet-500/15 text-violet-500",
  "bg-teal-500/15 text-teal-500",
  "bg-amber-500/15 text-amber-500",
  "bg-rose-500/15 text-rose-500",
];

function WorkspaceMenu({ product }: { product: Product }) {
  const groups: [string, readonly string[]][] = [
    [product.area, product.menu],
    ["Workspaces", ["Operations", "Client support", "Teams", "Reports"]],
    ["Community", ["Announcements", "Design club", "Developers"]],
  ];
  return (
    <div className="grid grid-cols-[40px_160px] border-e">
      <div className="flex flex-col items-center gap-4 border-e bg-muted/40 py-4">
        {navIcons.map((Icon, i) => (
          <Icon key={i} className={cn("size-3.5", i > 0 && "text-muted-foreground")} />
        ))}
      </div>
      <div className="space-y-1 p-2">
        {groups.map(([label, menu]) => (
          <div key={label}>
            <p className="px-2 pt-2 pb-1 text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
              {label}
            </p>
            {menu.map((title, i) => {
              const LinkIcon = [Home, Bell, Inbox, Users, Folder][i];
              return (
                <div
                  key={title}
                  className={cn(
                    "flex h-7 items-center gap-1.5 rounded-md px-2",
                    title === product.page ? "bg-muted font-medium" : "text-muted-foreground",
                  )}
                >
                  <LinkIcon className="size-3" />
                  {title}
                  {title === "Clients" && (
                    <Badge size="xs" variant="destructive-light">
                      Beta
                    </Badge>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProductShell({ product }: { product: Product }) {
  const Logo = product.icon;
  return (
    <div
      className={cn(
        "relative aspect-[3/4] select-none overflow-hidden rounded-2xl border bg-linear-to-bl",
        product.background,
      )}
    >
      <div className="absolute start-[7%] top-[5.5%] w-[512px] origin-top-left scale-[.66667] rounded-t-2xl bg-white/30 p-2 text-[11px] leading-4 text-foreground sm:scale-100">
        <div className="overflow-hidden rounded-xl border bg-background">
          <header className="flex h-10 items-center gap-2 border-b px-2">
            <IconTile size="sm" className={cn("size-6 border-0 text-white", product.color)}>
              <Logo className="size-3.5" />
            </IconTile>
            <div className="leading-3">
              <span className="font-medium">{product.name}</span>
              <div className="text-[10px] text-muted-foreground">{product.total}</div>
            </div>
            <ChevronDown className="size-3" />/<span>{product.path}</span>/
            <span>{product.page}</span>
            <Kbd className="ms-auto">⌘ K</Kbd>
          </header>
          <div className="grid grid-cols-[200px_1fr]">
            <WorkspaceMenu product={product} />
            <div className="min-w-0 space-y-2 p-2.5">
              <div>
                <p className="font-semibold">{product.page}</p>
                <span className="text-muted-foreground">{product.total}</span>
              </div>
              <Card className="gap-0 rounded-xl p-2.5 text-[11px]">
                <span className="text-muted-foreground">{product.metric}</span>
                <div className="text-lg font-semibold tracking-tight">{product.amount}</div>
                <div className="mt-2 flex h-7 items-end gap-7">
                  {[13, 21, 16, 24, 18, 12, 25].map((h, i) => (
                    <span
                      key={i}
                      className="w-1.5 shrink-0 rounded-full bg-foreground/10"
                      style={{ height: h }}
                    />
                  ))}
                </div>
              </Card>
              <Card className="gap-0 rounded-xl py-0">
                <ItemGroup className="gap-0 divide-y">
                  {product.rows.map(([title, detail], index) => (
                    <Item key={title} className="flex-nowrap gap-2 rounded-none border-0 p-2">
                      <IconTile className={cn("size-6 border-0", tones[index])}>
                        <Logo className="size-3.5" />
                      </IconTile>
                      <ItemContent className="gap-0">
                        <ItemTitle className="text-[11px] leading-[14px]">{title}</ItemTitle>
                        <ItemDescription className="text-[10px] leading-[14px]">
                          {detail}
                        </ItemDescription>
                      </ItemContent>
                    </Item>
                  ))}
                </ItemGroup>
              </Card>
              <Card className="gap-2 rounded-xl p-2.5">
                <div className="flex justify-between font-medium">
                  {product.report}
                  <MoreHorizontal className="size-4" />
                </div>
                {product.shape === "ring" ? (
                  <div className="size-24 rounded-full border-[13px] border-violet-500 border-s-violet-300 border-b-cyan-400" />
                ) : (
                  <div className="flex h-28 items-end gap-5">
                    {[85, 58, 70, 40, 62].map((value) => (
                      <div
                        key={value}
                        className="w-7 rounded-t-md bg-violet-500"
                        style={{ height: value }}
                      />
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
