import type { FeatureCollection, LineString, Polygon } from "geojson";
import type { StyleSpecification } from "maplibre-gl";

/** An original diagram around the demo coordinates, never real street or building data. */
export function createFleetSchematicStyle(): StyleSpecification {
  const roads: FeatureCollection<LineString> = { type: "FeatureCollection", features: [] };
  const buildings: FeatureCollection<Polygon> = { type: "FeatureCollection", features: [] };
  const longitudes = Array.from({ length: 9 }, (_, index) => -80.201 + index * 0.003);
  const latitudes = Array.from({ length: 7 }, (_, index) => 25.745 + index * 0.005);
  for (const longitude of longitudes)
    roads.features.push({
      type: "Feature",
      geometry: {
        type: "LineString",
        coordinates: [
          [longitude, latitudes[0]],
          [longitude, latitudes.at(-1)!],
        ],
      },
      properties: {},
    });
  for (const latitude of latitudes)
    roads.features.push({
      type: "Feature",
      geometry: {
        type: "LineString",
        coordinates: [
          [longitudes[0], latitude],
          [longitudes.at(-1)!, latitude],
        ],
      },
      properties: {},
    });
  for (let column = 0; column < longitudes.length - 1; column++)
    for (let row = 0; row < latitudes.length - 1; row++) {
      if ((column + row * 3) % 7 === 0) continue;
      for (let parcel = 0; parcel < 2; parcel++) {
        const left = longitudes[column] + 0.00035 + parcel * 0.00125;
        const bottom = latitudes[row] + 0.00055 + (column % 2) * 0.0003;
        const right = left + 0.00085;
        const top = bottom + 0.0023 + (row % 2) * 0.0007;
        buildings.features.push({
          type: "Feature",
          geometry: {
            type: "Polygon",
            coordinates: [
              [
                [left, bottom],
                [right, bottom],
                [right, top],
                [left, top],
                [left, bottom],
              ],
            ],
          },
          properties: {
            height: 12 + ((column * 17 + row * 11 + parcel * 7) % 58),
            color: (row + column) % 3 === 0 ? "#dbd7e5" : "#e4e2dd",
          },
        });
      }
    }
  return {
    version: 8,
    sources: {
      "schematic-roads": { type: "geojson", data: roads },
      "schematic-buildings": { type: "geojson", data: buildings },
    },
    layers: [
      { id: "schematic-ground", type: "background", paint: { "background-color": "#eaf0e6" } },
      {
        id: "schematic-road-edge",
        source: "schematic-roads",
        type: "line",
        paint: { "line-color": "#daddd5", "line-width": 22 },
      },
      {
        id: "schematic-roads",
        source: "schematic-roads",
        type: "line",
        paint: { "line-color": "#ffffff", "line-width": 18 },
      },
      {
        id: "schematic-road-centers",
        source: "schematic-roads",
        type: "line",
        paint: { "line-color": "#d8d9d4", "line-width": 1, "line-dasharray": [3, 4] },
      },
      {
        id: "schematic-buildings",
        source: "schematic-buildings",
        type: "fill-extrusion",
        paint: {
          "fill-extrusion-color": ["get", "color"],
          "fill-extrusion-height": ["get", "height"],
          "fill-extrusion-base": 0,
          "fill-extrusion-opacity": 0.9,
        },
      },
    ],
  };
}
