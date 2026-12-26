// Free ReUI c-input-group-1, c-kbd-2 and c-table-1 with a searchable
// local inventory. MIT (c) Keenthemes.
import { useEffect, useRef, useState } from "react";
import { Search, TrendingDown, TrendingUp, X } from "lucide-react";
import { Badge } from "@/components/reui/badge";
import { Frame, FramePanel } from "@/components/reui/frame";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Kbd } from "@/components/ui/kbd";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { BlockProps } from "@/data/types";
import { findCompanies, investments, movers, usd } from "./list-model";
import { InitialTile, ListHeader, ListSurface } from "./list-shared";

function CompanySearch({ query, onChange }: { query: string; onChange: (value: string) => void }) {
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.shiftKey ||
        (!event.metaKey && !event.ctrlKey) ||
        event.key.toLowerCase() !== "k"
      )
        return;
      if (
        event.target instanceof HTMLElement &&
        event.target !== field.current &&
        event.target.closest("input,textarea,[contenteditable=true],[role=dialog]")
      )
        return;
      event.preventDefault();
      field.current?.focus();
      field.current?.select();
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);
  return (
    <InputGroup className="h-8 w-full min-w-0 max-w-46 max-[390px]:max-w-36">
      <InputGroupInput
        ref={field}
        type="text"
        aria-label="Search"
        placeholder="Search"
        autoComplete="off"
        value={query}
        aria-keyshortcuts="Control+k Meta+k"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && query) {
            event.preventDefault();
            event.stopPropagation();
            onChange("");
          }
        }}
      />
      <InputGroupAddon>
        <Search />
      </InputGroupAddon>
      <InputGroupAddon align="inline-end">
        {query ? (
          <InputGroupButton
            type="button"
            size="icon-xs"
            aria-label="Clear search"
            onClick={() => {
              onChange("");
              field.current?.focus();
            }}
          >
            <X />
          </InputGroupButton>
        ) : (
          <Kbd aria-hidden="true">⌘ K</Kbd>
        )}
      </InputGroupAddon>
    </InputGroup>
  );
}

export default function CompanyList({ block }: BlockProps) {
  const [query, setQuery] = useState("");
  const recent = block.id === "list-10";
  const rows = findCompanies(recent ? investments : movers, query);
  return (
    <ListSurface title={block.name} width="max-w-xl">
      <Frame stacked>
        <ListHeader title={block.name}>
          <CompanySearch query={query} onChange={setQuery} />
        </ListHeader>
        <FramePanel className="p-0">
          <Table className="table-fixed" aria-label={block.name}>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="h-10 w-[52%] pl-3.5 text-muted-foreground min-[510px]:w-2/5">
                  {recent ? "Company" : "Name"}
                </TableHead>
                <TableHead className="h-10 text-muted-foreground max-[509px]:hidden">
                  {recent ? "Sector" : "Status"}
                </TableHead>
                <TableHead className="h-10 w-[48%] pr-3.5 text-right text-muted-foreground min-[510px]:w-36">
                  {recent ? "Value Change" : "Active"}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => {
                const gain = row.change >= 0;
                const extra =
                  "sector" in row ? (
                    row.sector
                  ) : (
                    <Badge
                      size="sm"
                      variant={
                        row.status === "Active"
                          ? "success-light"
                          : row.status === "New"
                            ? "info-light"
                            : "warning-light"
                      }
                    >
                      {row.status}
                    </Badge>
                  );
                return (
                  <TableRow key={row.name}>
                    <TableCell className="py-3 pl-3.5 whitespace-normal max-[360px]:pl-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <InitialTile color={row.color} name={row.name} circle={!recent} />
                        <div className="min-w-0 wrap-anywhere">
                          <p className="font-medium">{row.name}</p>
                          <p className="text-muted-foreground max-[509px]:text-xs">
                            {"date" in row ? row.date : row.city}
                          </p>
                          <div className="mt-0.5 text-xs text-muted-foreground min-[510px]:hidden">
                            {extra}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-normal max-[509px]:hidden">{extra}</TableCell>
                    <TableCell className="pr-3.5 text-right font-medium tabular-nums max-[360px]:pr-2">
                      <div
                        className={
                          "flex items-center justify-end gap-1 " +
                          (gain ? "text-emerald-700 dark:text-emerald-400" : "text-destructive")
                        }
                      >
                        {!recent &&
                          (gain ? (
                            <TrendingUp className="size-4" />
                          ) : (
                            <TrendingDown className="size-4" />
                          ))}
                        {gain ? "+" : "−"}
                        {recent
                          ? usd(Math.abs(row.change))
                          : Math.abs(row.change) >= 1000000
                            ? "$" + Math.abs(row.change) / 1000000 + "M"
                            : "$" + Math.abs(row.change) / 1000 + "k"}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {!rows.length && (
                <TableRow>
                  <TableCell className="h-28 text-center text-muted-foreground" colSpan={3}>
                    No matching companies
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <p role="status" className="sr-only">
            {rows.length} {rows.length === 1 ? "company" : "companies"}
          </p>
        </FramePanel>
      </Frame>
    </ListSurface>
  );
}
