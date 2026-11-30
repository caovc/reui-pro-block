import { useEffect, useRef, useState } from "react";
import type { FeatureCollection, Point, Polygon } from "geojson";
import {
  LngLatBounds,
  Map as MapLibre,
  Marker,
  NavigationControl,
  type GeoJSONSource,
} from "maplibre-gl";
import { LocateFixed, MapPin, RotateCcw, X } from "lucide-react";
import { prepareMapLibre } from "@/lib/maplibre-runtime";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert";
import { robotStatusLabels, type FleetRobot, type RobotFleetBook } from "./robot-fleet-model";
import { type RunFleetCommand } from "./robot-fleet-state";
import {
  RobotFleetPage,
  RobotFleetLink,
  RobotFleetStatus,
  RobotFleetRobotFacts,
  type RobotHref,
} from "./robot-fleet-ui";
import { RobotFleetRobotActions } from "./robot-fleet-robots";
import { createFleetSchematicStyle } from "./robot-fleet-map-model";
import "./robot-fleet-map.css";

const colorFor = (robot: FleetRobot) =>
  robot.status === "fault" || robot.status === "offline"
    ? "#ff5d84"
    : robot.status === "paused"
      ? "#ffbd00"
      : robot.status === "on-run" || robot.status === "returning"
        ? "#00bca8"
        : "#9b8e9f";
function robotFeatures(book: RobotFleetBook): FeatureCollection<Point> {
  return {
    type: "FeatureCollection",
    features: book.robots.map((robot) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: robot.position },
      properties: {
        id: robot.id,
        status: robot.status,
        weight: robot.status === "on-run" ? 1 : 0.5,
      },
    })),
  };
}
function zoneFeatures(book: RobotFleetBook): FeatureCollection<Polygon> {
  return {
    type: "FeatureCollection",
    features: book.zones.map((zone, index) => {
      const rows = book.robots.filter((robot) => robot.zoneId === zone.id);
      const lon = rows.length
        ? rows.reduce((sum, row) => sum + row.position[0], 0) / rows.length
        : -80.195 + index * 0.003;
      const lat = rows.length
        ? rows.reduce((sum, row) => sum + row.position[1], 0) / rows.length
        : 25.755;
      return {
        type: "Feature",
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [lon - 0.002, lat - 0.003],
              [lon + 0.002, lat - 0.003],
              [lon + 0.002, lat + 0.003],
              [lon - 0.002, lat + 0.003],
              [lon - 0.002, lat - 0.003],
            ],
          ],
        },
        properties: {
          name: zone.name,
          count: rows.length,
          color: ["#00bca8", "#ffbd00", "#bca7e8", "#ff8f9d", "#72b1d7"][index % 5],
        },
      };
    }),
  };
}

export function RobotFleetMap({
  book,
  href,
  run,
  query,
}: {
  book: RobotFleetBook;
  href: RobotHref;
  run: RunFleetCommand;
  query: URLSearchParams;
}) {
  const [tab, setTab] = useState("Fleet");
  const [selected, setSelected] = useState<string | null>(query.get("robot"));
  const [ready, setReady] = useState(false);
  const [basemap, setBasemap] = useState("streets");
  const [noticeDismissed, setNoticeDismissed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibre | null>(null);
  const markers = useRef(new Map<string, Marker>());
  const latest = useRef({ book, selected, tab });
  useEffect(() => {
    latest.current = { book, selected, tab };
  }, [book, selected, tab]);
  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let active = true;
    let resize: ResizeObserver | undefined;
    let map: MapLibre | undefined;
    let locationsOnly = false;
    setReady(false);
    setError(null);
    setBasemap("streets");
    setNoticeDismissed(false);
    const owned = markers.current;
    try {
      prepareMapLibre();
      map = new MapLibre({
        container: element,
        style: "https://tiles.openfreemap.org/styles/positron",
        center: [-80.189, 25.762],
        zoom: 14.2,
        pitch: 48,
        bearing: -18,
        maxZoom: 18,
        renderWorldCopies: false,
        attributionControl: { compact: false },
      });
      mapRef.current = map;
      map.addControl(new NavigationControl({ showCompass: true }), "bottom-right");
      map
        .getCanvas()
        .setAttribute("aria-label", "Bricklane robot map. Arrow keys pan; plus and minus zoom.");
      map.on("error", (event) => {
        if (!active) return;
        setError(event.error?.message ?? "Map data could not load.");
        // An explicitly labelled original diagram keeps fleet controls usable offline.
        if (map && !map.isStyleLoaded() && !locationsOnly) {
          locationsOnly = true;
          setBasemap("schematic");
          map.setStyle(createFleetSchematicStyle(), { diff: false });
        }
      });
      map.on("load", () => {
        if (!active || !map) return;
        map.addSource("bricklane-robot-points", {
          type: "geojson",
          data: robotFeatures(latest.current.book),
        });
        map.addSource("bricklane-robot-zones", {
          type: "geojson",
          data: zoneFeatures(latest.current.book),
        });
        map.addLayer({
          id: "robot-zones",
          type: "fill",
          source: "bricklane-robot-zones",
          paint: { "fill-color": ["get", "color"], "fill-opacity": 0.18 },
          layout: { visibility: "none" },
        });
        map.addLayer({
          id: "robot-zone-borders",
          type: "line",
          source: "bricklane-robot-zones",
          paint: { "line-color": ["get", "color"], "line-width": 2 },
          layout: { visibility: "none" },
        });
        map.addLayer({
          id: "robot-heat",
          type: "heatmap",
          source: "bricklane-robot-points",
          paint: {
            "heatmap-weight": ["get", "weight"],
            "heatmap-radius": 65,
            "heatmap-opacity": 0.65,
            "heatmap-color": [
              "interpolate",
              ["linear"],
              ["heatmap-density"],
              0,
              "rgba(0,203,181,0)",
              0.25,
              "#adedd7",
              0.55,
              "#ffda28",
              1,
              "#ff5d84",
            ],
          },
          layout: { visibility: "none" },
        });
        if (map.getSource("openmaptiles"))
          map.addLayer({
            id: "bricklane-buildings",
            source: "openmaptiles",
            "source-layer": "building",
            type: "fill-extrusion",
            minzoom: 13,
            paint: {
              "fill-extrusion-color": "#e0dce3",
              "fill-extrusion-height": ["coalesce", ["get", "render_height"], ["get", "height"], 8],
              "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
              "fill-extrusion-opacity": 0.65,
            },
          });
        setReady(true);
        if (!locationsOnly) setError(null);
      });
      resize = new ResizeObserver(() => map?.resize());
      resize.observe(element);
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "This browser could not start the map.";
      queueMicrotask(() => {
        if (active) setError(message);
      });
    }
    return () => {
      active = false;
      resize?.disconnect();
      for (const marker of owned.values()) marker.remove();
      owned.clear();
      map?.remove();
      mapRef.current = null;
    };
  }, [attempt]);
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    (map.getSource("bricklane-robot-points") as GeoJSONSource).setData(robotFeatures(book));
    (map.getSource("bricklane-robot-zones") as GeoJSONSource).setData(zoneFeatures(book));
    for (const layer of ["robot-zones", "robot-zone-borders"])
      map.setLayoutProperty(layer, "visibility", tab === "Zones" ? "visible" : "none");
    map.setLayoutProperty("robot-heat", "visibility", tab === "Heatmap" ? "visible" : "none");
    const visible = new Set(book.robots.map((robot) => robot.id));
    for (const [id, marker] of markers.current)
      if (!visible.has(id)) {
        marker.remove();
        markers.current.delete(id);
      }
    for (const robot of book.robots) {
      let marker = markers.current.get(robot.id);
      if (!marker) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "robot-fleet-map-marker";
        button.textContent = robot.name.split(" ").at(-1) ?? "R";
        button.addEventListener("click", () => setSelected(robot.id));
        marker = new Marker({ element: button, anchor: "center" })
          .setLngLat(robot.position)
          .addTo(map);
        markers.current.set(robot.id, marker);
      }
      marker.setLngLat(robot.position);
      const button = marker.getElement();
      button.setAttribute("aria-label", `${robot.name}, ${robotStatusLabels[robot.status]}`);
      button.setAttribute("aria-pressed", String(selected === robot.id));
      button.style.setProperty("--marker-color", colorFor(robot));
    }
  }, [book, selected, tab, ready]);
  useEffect(() => {
    const robot = book.robots.find((row) => row.id === selected);
    if (ready && robot) mapRef.current?.easeTo({ center: robot.position, duration: 0 });
  }, [book.robots, selected, ready]);
  function fit() {
    const bounds = new LngLatBounds();
    for (const robot of book.robots) bounds.extend(robot.position);
    if (!bounds.isEmpty())
      mapRef.current?.fitBounds(bounds, { padding: 55, maxZoom: 15, duration: 0 });
  }
  const robot = book.robots.find((row) => row.id === selected);
  return (
    <RobotFleetPage
      title="Live map"
      tab={tab}
      tabs={["Fleet", "Zones", "Heatmap"]}
      onTabChange={setTab}
    >
      <div className="robot-fleet-map-wrap">
        <div
          ref={container}
          className="robot-fleet-map-canvas"
          data-ready={ready}
          data-basemap={basemap}
        />
        <div className="robot-fleet-map-tools">
          <Button variant="outline" size="sm" disabled={!ready} onClick={fit}>
            <LocateFixed />
            Fit fleet
          </Button>
          <span>
            {book.robots.length} robots · {book.zones.length} zones
          </span>
        </div>
        {!ready && !error && <div className="robot-fleet-map-loading">Loading street map…</div>}
        {error && !noticeDismissed && (
          <Alert variant="destructive" className="robot-fleet-map-error">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Dismiss street map notice"
              onClick={() => setNoticeDismissed(true)}
            >
              <X />
            </Button>
            <AlertTitle>{ready ? "Street basemap unavailable" : "Map unavailable"}</AlertTitle>
            <AlertDescription>
              {ready
                ? "Showing schematic streets and buildings. Fleet positions, service zones and controls remain available."
                : "The map could not start. Use the fleet location list or retry."}
              <Button size="sm" variant="outline" onClick={() => setAttempt((value) => value + 1)}>
                <RotateCcw />
                Retry map
              </Button>
            </AlertDescription>
          </Alert>
        )}
        {robot && (
          <section
            className="robot-fleet-map-selection"
            aria-label={`Selected robot ${robot.name}`}
          >
            <header>
              <RobotFleetLink href={href(`/robots/${robot.id}`)}>{robot.name}</RobotFleetLink>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Close robot selection"
                onClick={() => setSelected(null)}
              >
                <X />
              </Button>
            </header>
            <RobotFleetStatus status={robot.status} />
            <RobotFleetRobotFacts robot={robot} />
            <RobotFleetRobotActions robot={robot} run={run} />
          </section>
        )}
        <div className="robot-fleet-map-legend">
          <MapPin />
          {basemap === "schematic" && <span>Schematic · </span>}
          {tab === "Fleet"
            ? "Select a robot to review its status"
            : tab === "Zones"
              ? "Service area boundaries"
              : "Current robot density"}
        </div>
      </div>
      <details
        className="robot-fleet-map-accessible"
        onToggle={(event) => {
          if (event.currentTarget.open) setNoticeDismissed(true);
        }}
      >
        <summary>Fleet locations and status</summary>
        <div>
          {book.robots.map((row) => (
            <Button key={row.id} variant="ghost" size="sm" onClick={() => setSelected(row.id)}>
              {row.name} · {robotStatusLabels[row.status]}
            </Button>
          ))}
        </div>
      </details>
    </RobotFleetPage>
  );
}
