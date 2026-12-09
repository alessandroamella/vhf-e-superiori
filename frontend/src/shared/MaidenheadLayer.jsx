import L from "leaflet";
import PropTypes from "prop-types";
import { useCallback, useEffect, useRef } from "react";
import { useMap, useMapEvents } from "react-leaflet";
import { latLonToLocator, squareToSouthWest } from "./maidenhead";

const MAX_CELLS = 250;

// step sizes in degrees and locator precision
const LEVELS = [
  { lon: 20, lat: 10, precision: 2, font: 18 },
  { lon: 2, lat: 1, precision: 4, font: 13 },
  { lon: 5 / 60, lat: 2.5 / 60, precision: 6, font: 10 },
];

const levelForZoom = (zoom) => (zoom < 6 ? 0 : zoom < 11 ? 1 : 2);

const countCells = (level, b) => {
  const cols = Math.ceil((b.east - b.west) / level.lon) + 1;
  const rows = Math.ceil((b.north - b.south) / level.lat) + 1;
  return cols * rows;
};

const STROKE = { color: "#334155", weight: 1, opacity: 0.45 };

const MaidenheadLayer = ({ highlight }) => {
  const map = useMap();
  const groupRef = useRef(null);

  const draw = useCallback(() => {
    const group = groupRef.current;
    if (!group) return;
    group.clearLayers();

    const zoom = map.getZoom();
    const view = map.getBounds();
    const b = {
      west: Math.max(view.getWest(), -180),
      east: Math.min(view.getEast(), 180),
      south: Math.max(view.getSouth(), -90),
      north: Math.min(view.getNorth(), 90),
    };

    let idx = levelForZoom(zoom);
    while (idx > 0 && countCells(LEVELS[idx], b) > MAX_CELLS) idx--;
    const level = LEVELS[idx];

    if (zoom >= 6 && Array.isArray(highlight)) {
      for (const sq of highlight) {
        const sw = squareToSouthWest(sq);
        if (!sw) continue;
        L.rectangle(
          [
            [sw.lat, sw.lon],
            [sw.lat + 1, sw.lon + 2],
          ],
          {
            ...STROKE,
            fill: true,
            fillColor: "#3b82f6",
            fillOpacity: 0.15,
            interactive: false,
          },
        ).addTo(group);
      }
    }

    const startLon = Math.floor((b.west + 180) / level.lon) * level.lon - 180;
    const startLat = Math.floor((b.south + 90) / level.lat) * level.lat - 90;

    for (let lon = startLon; lon < b.east; lon += level.lon) {
      for (let lat = startLat; lat < b.north; lat += level.lat) {
        const south = Math.max(lat, -90);
        const north = Math.min(lat + level.lat, 90);
        const west = Math.max(lon, -180);
        const east = Math.min(lon + level.lon, 180);
        if (north <= south || east <= west) continue;

        L.rectangle(
          [
            [south, west],
            [north, east],
          ],
          { ...STROKE, fill: false, interactive: false },
        ).addTo(group);

        const cLat = (south + north) / 2;
        const cLon = (west + east) / 2;
        const label = latLonToLocator(
          lat + level.lat / 2,
          lon + level.lon / 2,
          level.precision,
        );
        L.marker([cLat, cLon], {
          interactive: false,
          keyboard: false,
          icon: L.divIcon({
            className: "",
            html: `<div style="pointer-events:none;opacity:0.6;font-size:${level.font}px;font-weight:600;color:#1e293b;white-space:nowrap;transform:translate(-50%,-50%);text-shadow:0 0 2px #fff,0 0 2px #fff;">${label}</div>`,
            iconSize: [0, 0],
          }),
        }).addTo(group);
      }
    }
  }, [map, highlight]);

  useEffect(() => {
    const group = L.layerGroup().addTo(map);
    groupRef.current = group;
    draw();
    return () => {
      group.remove();
      groupRef.current = null;
    };
  }, [map, draw]);

  useMapEvents({ moveend: draw, zoomend: draw });

  return null;
};

MaidenheadLayer.propTypes = {
  highlight: PropTypes.arrayOf(PropTypes.string),
};

export default MaidenheadLayer;
