import { useEffect, useRef, useState } from "react";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";
import { Badge } from "@/components/reui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { downloadFile } from "@/lib/download";
import { initialTeam, weightedProgress, type initialGoals } from "./signal-model";

export default function SignalGoals({
  goals,
  onGoalsChange,
  goalId,
  goalHref,
  northStarHref,
}: {
  goals: typeof initialGoals;
  onGoalsChange: (goals: typeof initialGoals) => void;
  goalId: string | null;
  goalHref: (goalId?: string) => string;
  northStarHref: string;
}) {
  const [group, setGroup] = useState(0);
  const selectedLink = useRef<HTMLAnchorElement>(null);
  const linkedGroup = goals.findIndex(({ metrics }) => metrics.some(({ id }) => id === goalId));
  const activeGroup = linkedGroup === -1 ? group : linkedGroup;
  const perspective = goals[activeGroup];
  const totals = weightedProgress(perspective.metrics);
  const objectives = perspective.objectives.map((name) => ({
    name,
    ...weightedProgress(perspective.metrics.filter((metric) => metric.objective === name)),
  }));

  useEffect(() => {
    const link = selectedLink.current;
    if (!goalId || !link) return;
    link.scrollIntoView({ block: "nearest", inline: "nearest" });
    link.focus({ preventScroll: true });
  }, [goalId]);

  function selectPerspective(index: number) {
    setGroup(index);
    if (goalId && linkedGroup !== index) window.location.assign(goalHref());
  }

  function changeWeight(index: number, weight: number) {
    if (!Number.isInteger(weight) || weight < 0 || weight > 100) return;
    onGoalsChange(
      goals.map((item, position) =>
        position === activeGroup
          ? {
              ...item,
              metrics: item.metrics.map((metric, i) =>
                i === index ? { ...metric, weight } : metric,
              ),
            }
          : item,
      ),
    );
  }
  function exportGoals() {
    const rows = goals.flatMap(({ name, metrics }) =>
      metrics.map((metric) =>
        [
          name,
          metric.objective,
          metric.name,
          metric.actual,
          metric.target,
          metric.change,
          metric.owner,
          metric.weight,
        ].join(","),
      ),
    );
    downloadFile(
      "signal-goals.csv",
      ["Perspective,Objective,Metric,Actual,Target,Monthly change,Owner,Weight", ...rows].join(
        "\r\n",
      ),
      "text/csv",
    );
  }
  return (
    <Frame>
      <FrameHeader className="flex-wrap gap-3">
        <FrameTitle>KPI scorecard</FrameTitle>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href={northStarHref}>Open metric connections</a>
          </Button>
          <Button variant="outline" size="sm" onClick={exportGoals}>
            Export scorecard CSV
          </Button>
        </div>
      </FrameHeader>
      <FramePanel>
        <div className="mb-4 flex flex-wrap gap-2" aria-label="Scorecard perspectives">
          {goals.map((item, index) => {
            const score = weightedProgress(item.metrics);
            return (
              <Button
                variant={index === activeGroup ? "default" : "outline"}
                aria-pressed={index === activeGroup}
                key={item.name}
                onClick={() => selectPerspective(index)}
              >
                {item.name} {score.progress}%
              </Button>
            );
          })}
        </div>
        <ul aria-label="Objective progress" className="mb-4 flex flex-wrap gap-3">
          {objectives.map((objective) => (
            <li key={objective.name} className="rounded-md border px-3 py-2 text-sm">
              {objective.name} <strong>{objective.progress}%</strong>
            </li>
          ))}
        </ul>
        {totals.weight !== 100 && (
          <Badge variant="warning-light" className="mb-4" role="status">
            Weights add up to {totals.weight}%.
          </Badge>
        )}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Metric</TableHead>
              <TableHead>Actual</TableHead>
              <TableHead>Target</TableHead>
              <TableHead>Monthly change</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Weight (%)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {perspective.metrics.map((metric, index) => (
              <TableRow key={metric.id} data-state={metric.id === goalId ? "selected" : undefined}>
                <TableCell className="whitespace-normal">
                  <a
                    href={goalHref(metric.id)}
                    ref={metric.id === goalId ? selectedLink : undefined}
                    aria-current={metric.id === goalId ? "location" : undefined}
                    className="rounded-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {metric.name}
                  </a>
                  <span className="block text-xs text-muted-foreground">{metric.objective}</span>
                </TableCell>
                <TableCell>
                  {metric.actual}
                  {metric.actual < metric.target * 0.9 && (
                    <Badge variant="warning-light" className="ml-2">
                      Below target
                    </Badge>
                  )}
                </TableCell>
                <TableCell>{metric.target}</TableCell>
                <TableCell>
                  {metric.change > 0 ? "+" : ""}
                  {metric.change}
                </TableCell>
                <TableCell>
                  {initialTeam.find((member) => member.id === metric.owner)?.name}
                </TableCell>
                <TableCell>
                  <Input
                    className="w-18"
                    type="number"
                    min="0"
                    max="100"
                    value={metric.weight}
                    aria-label={`${metric.name} weight`}
                    onChange={(event) => changeWeight(index, Number(event.currentTarget.value))}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </FramePanel>
    </Frame>
  );
}
