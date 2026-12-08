import { useState, type Dispatch, type SetStateAction } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  addEdge,
  applyEdgeChanges,
  type Connection,
  type Edge,
} from "@xyflow/react";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { canLinkSignal } from "./signal-model";
import "@xyflow/react/dist/style.css";

const nodes = [
  {
    id: "visits",
    type: "input",
    position: { x: 15, y: 20 },
    data: { label: "Qualified visits" },
    deletable: false,
  },
  {
    id: "setup",
    position: { x: 220, y: 20 },
    data: { label: "Workspace setup" },
    deletable: false,
  },
  {
    id: "team",
    position: { x: 220, y: 145 },
    data: { label: "Team invitations" },
    deletable: false,
  },
  {
    id: "adoption",
    type: "output",
    position: { x: 430, y: 80 },
    data: { label: "Weekly adoption" },
    deletable: false,
  },
];

export default function SignalNorthStar({
  edges,
  onEdgesChange,
  scorecardHref,
}: {
  edges: Edge[];
  onEdgesChange: Dispatch<SetStateAction<Edge[]>>;
  scorecardHref: string;
}) {
  const [linkError, setLinkError] = useState("");
  const [source, setSource] = useState(nodes[0].id);
  const [target, setTarget] = useState(nodes[1].id);

  function connect(connection: Connection) {
    if (!canLinkSignal(edges, connection.source, connection.target)) {
      setLinkError("Choose a new link without a cycle.");
      return;
    }
    setLinkError("");
    onEdgesChange((current) =>
      canLinkSignal(current, connection.source, connection.target)
        ? addEdge(connection, current)
        : current,
    );
  }

  return (
    <Frame>
      <FrameHeader className="flex-wrap gap-3">
        <FrameTitle>Metric connections</FrameTitle>
        <Button variant="outline" size="sm" asChild>
          <a href={scorecardHref}>Open KPI scorecard</a>
        </Button>
      </FrameHeader>
      <FramePanel>
        <div className="signal-network">
          <ReactFlow
            defaultNodes={nodes}
            edges={edges}
            onConnect={connect}
            onEdgesChange={(changes) =>
              onEdgesChange((current) => applyEdgeChanges(changes, current))
            }
            fitView
            aria-label="North Star metric map"
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={20} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>
        <form
          className="mt-4 flex flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            connect({ source, target, sourceHandle: null, targetHandle: null });
          }}
        >
          <Select value={source} onValueChange={setSource}>
            <SelectTrigger aria-label="From metric">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {nodes
                .filter((node) => node.type !== "output")
                .map((node) => (
                  <SelectItem key={node.id} value={node.id}>
                    {node.data.label}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          <Select value={target} onValueChange={setTarget}>
            <SelectTrigger aria-label="To metric">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {nodes
                .filter((node) => node.type !== "input")
                .map((node) => (
                  <SelectItem key={node.id} value={node.id}>
                    {node.data.label}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          <Button type="submit" variant="outline">
            Connect metrics
          </Button>
        </form>
        {linkError && (
          <p role="status" className="mt-2 text-sm text-destructive">
            {linkError}
          </p>
        )}
      </FramePanel>
    </Frame>
  );
}
