import { useEffect, useRef } from "react"
import mapboxgl from "mapbox-gl"
import "mapbox-gl/dist/mapbox-gl.css"
import MapboxDraw from '@mapbox/mapbox-gl-draw';
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css';

const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN

if (TOKEN) {
  mapboxgl.accessToken = TOKEN
}

const PALETTE = [
  "#ef4444", "#f97316", "#f59e0b", "#eab308",
  "#84cc16", "#22c55e", "#10b981", "#14b8a6",
  "#06b6d4", "#0ea5e9", "#3b82f6", "#6366f1",
  "#8b5cf6", "#a855f7", "#d946ef", "#ec4899",
  "#f43f5e", "#64748b", "#0891b2", "#7c3aed",
  "#db2777", "#dc2626",
]

function colorForId(id) {
  if (!id) return PALETTE[0]
  let hash = 0
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0
  }
  return PALETTE[hash % PALETTE.length]
}

function buildFeatureCollection(zones, selectedZoneId) {
  return {
    type: "FeatureCollection",
    features: zones
      .filter((z) => Number.isFinite(z.centerLat) && Number.isFinite(z.centerLng))
      .filter((z) => !z.circleHidden)
      .map((z) => ({
        type: "Feature",
        id: z.id,
        properties: {
          id: z.id,
          name: z.name,
          isAirport: !!z.isAirport,
          color: z.circleColor || colorForId(z.id),
          radius: Number.isFinite(z.circleRadius) ? z.circleRadius : 13,
          selected: z.id === selectedZoneId,
        },
        geometry: {
          type: "Point",
          coordinates: [z.centerLng, z.centerLat],
        },
      })),
  }
}


function buildPolygonCollection(zones, selectedZoneId) {
  return {
    type: "FeatureCollection",
    features: zones
      .filter((z) => z.polygon && Array.isArray(z.polygon))
      .map((z) => {
        // Polygon could be stored as either:
        //   - Outer ring only: [[lng, lat], [lng, lat], ...]
        //   - Or wrapped: [[[lng, lat], [lng, lat], ...]]
        const coords =
          Array.isArray(z.polygon[0]) && Array.isArray(z.polygon[0][0])
            ? z.polygon
            : [z.polygon]
        return {
          type: "Feature",
          id: z.id,
          properties: {
            id: z.id,
            name: z.name,
            color: z.polygonColor || colorForId(z.id),
            selected: z.id === selectedZoneId,
          },
          geometry: {
            type: "Polygon",
            coordinates: coords,
          },
        }
      }),
  }
}

const DRAW_PAINT_OVERRIDES = [
  { id: "gl-draw-polygon-fill-inactive.cold", prop: "fill-color" },
  { id: "gl-draw-polygon-fill-inactive.hot", prop: "fill-color" },
  { id: "gl-draw-polygon-fill-active.cold", prop: "fill-color" },
  { id: "gl-draw-polygon-fill-active.hot", prop: "fill-color" },
  { id: "gl-draw-polygon-stroke-inactive.cold", prop: "line-color" },
  { id: "gl-draw-polygon-stroke-inactive.hot", prop: "line-color" },
  { id: "gl-draw-polygon-stroke-active.cold", prop: "line-color" },
  { id: "gl-draw-polygon-stroke-active.hot", prop: "line-color" },
  { id: "gl-draw-line-inactive.cold", prop: "line-color" },
  { id: "gl-draw-line-inactive.hot", prop: "line-color" },
  { id: "gl-draw-line-active.cold", prop: "line-color" },
  { id: "gl-draw-line-active.hot", prop: "line-color" },
  { id: "gl-draw-polygon-and-line-vertex-inactive.cold", prop: "circle-color" },
  { id: "gl-draw-polygon-and-line-vertex-inactive.hot", prop: "circle-color" },
]

function applyDrawColor(map, color) {
  if (!map || !color) return
  for (const { id, prop } of DRAW_PAINT_OVERRIDES) {
    if (map.getLayer(id)) {
      try {
        map.setPaintProperty(id, prop, color)
      } catch (_) {
        // ignore — some layers may not exist depending on mode
      }
    }
  }
}

export default function MapboxZoneMap({ zones = [], selectedZoneId, onZoneClick, onPolygonDrawn, onDeletePolygonRequest, flyTo, polygonColor, dataUpdatedAt }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const onClickRef = useRef(onZoneClick)
  const onPolygonDrawnRef = useRef(onPolygonDrawn)
  const onDeletePolygonRequestRef = useRef(onDeletePolygonRequest)
  const selectedZoneIdRef = useRef(selectedZoneId)
  const polygonColorRef = useRef(polygonColor)
  const drawRef = useRef(null)
  const zonesRefForDelete = useRef(zones)

  useEffect(() => {
    onClickRef.current = onZoneClick
  }, [onZoneClick])

  useEffect(() => {
    onPolygonDrawnRef.current = onPolygonDrawn
  }, [onPolygonDrawn])

  useEffect(() => {
    onDeletePolygonRequestRef.current = onDeletePolygonRequest
  }, [onDeletePolygonRequest])

  useEffect(() => {
    zonesRefForDelete.current = zones
  }, [zones])

  useEffect(() => {
    selectedZoneIdRef.current = selectedZoneId
  }, [selectedZoneId])

  useEffect(() => {
    polygonColorRef.current = polygonColor
    const map = mapRef.current
    if (!map) return
    const apply = () => applyDrawColor(map, polygonColor)
    if (map.isStyleLoaded()) apply()
    else map.once("load", apply)
  }, [polygonColor])

  useEffect(() => {
    if (!TOKEN || !containerRef.current || mapRef.current) return

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: [55.0, 25.0],
      zoom: 7,
    })
    mapRef.current = map

    // Initialize Mapbox Draw control for polygon drawing with custom styles
    const draw = new MapboxDraw({
      displayControlsDefault: false,
      controls: {
        polygon: true,
        trash: true,
      },
      defaultMode: "simple_select",
    })
    drawRef.current = draw

    // Add draw control to top-left of map
    map.addControl(draw, "top-left")

    map.on("load", () => {
      // Source for polygon shapes (saved zone boundaries)
      // Source for polygon shapes (saved zone boundaries)
      map.addSource("zone-polygons", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      })

      // Polygon FILL layer (semi-transparent shape)
      map.addLayer({
        id: "zone-polygons-fill",
        type: "fill",
        source: "zone-polygons",
        paint: {
          "fill-color": ["get", "color"],
          "fill-opacity": [
            "case",
            ["==", ["get", "selected"], true], 0.45,
            0.25,
          ],
        },
      })

      // Polygon OUTLINE layer (border line)
      map.addLayer({
        id: "zone-polygons-outline",
        type: "line",
        source: "zone-polygons",
        paint: {
          "line-color": ["get", "color"],
          "line-width": [
            "case",
            ["==", ["get", "selected"], true], 3,
            1.5,
          ],
        },
      })

      // Source for zone center markers (circles)
      map.addSource("zones", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      })

      // Circles layer (uses circleRadius + circleColor from each zone)
      map.addLayer({
        id: "zones-circles",
        type: "circle",
        source: "zones",
        paint: {
          "circle-radius": [
            "case",
            ["==", ["get", "selected"], true], ["+", ["get", "radius"], 5],
            ["get", "radius"],
          ],
          "circle-color": ["get", "color"],
          "circle-opacity": 0.55,
          "circle-stroke-width": [
            "case",
            ["==", ["get", "selected"], true], 3,
            1.5,
          ],
          "circle-stroke-color": "#0f172a",
        },
      })

      map.on("click", "zones-circles", (e) => {
        const feat = e.features?.[0]
        if (feat?.properties?.id) {
          onClickRef.current?.(feat.properties.id)
        }
      })
      map.on("mouseenter", "zones-circles", () => {
        map.getCanvas().style.cursor = "pointer"
      })
      map.on("mouseleave", "zones-circles", () => {
        map.getCanvas().style.cursor = ""
      })

      map.on("click", "zone-polygons-fill", (e) => {
        const feat = e.features?.[0]
        if (feat?.properties?.id) {
          onClickRef.current?.(feat.properties.id)
        }
      })
      map.on("mouseenter", "zone-polygons-fill", () => {
        map.getCanvas().style.cursor = "pointer"
      })
      map.on("mouseleave", "zone-polygons-fill", () => {
        map.getCanvas().style.cursor = ""
      })

      // Intercept clicks on the mapbox-gl-draw trash button. If a saved zone
      // is selected and has a polygon, fire onDeletePolygonRequest instead of
      // the library default (which only deletes Draw-managed features).
      const trashBtn = containerRef.current?.querySelector(
        ".mapbox-gl-draw_trash"
      )
      if (trashBtn) {
        trashBtn.addEventListener(
          "click",
          (ev) => {
            const draw = drawRef.current
            const drawFeatureCount = draw?.getAll()?.features?.length ?? 0
            if (drawFeatureCount > 0) return // let mapbox-draw cancel its own draw/edit
            const zoneId = selectedZoneIdRef.current
            if (!zoneId) return
            const zone = zonesRefForDelete.current.find((z) => z.id === zoneId)
            if (zone && zone.polygon && Array.isArray(zone.polygon)) {
              ev.preventDefault()
              ev.stopPropagation()
              onDeletePolygonRequestRef.current?.(zoneId)
            }
          },
          true
        )
      }

      map.on("draw.modechange", () => {
        applyDrawColor(map, polygonColorRef.current)
      })
      map.on("draw.actionable", () => {
        applyDrawColor(map, polygonColorRef.current)
      })

      // Listen for polygon draw completion
      map.on("draw.create", (e) => {
        const feature = e.features?.[0]
        if (!feature || feature.geometry?.type !== "Polygon") return

        const currentZoneId = selectedZoneIdRef.current
        if (!currentZoneId) {
          alert("Please click a zone on the map first to select it, then draw the polygon for that zone.")
          // Remove the drawn polygon since we can't save it
          if (drawRef.current) drawRef.current.deleteAll()
          return
        }

        // Apply the picked color to the drawn feature so it renders correctly briefly
        if (drawRef.current && polygonColorRef.current) {
          drawRef.current.setFeatureProperty(feature.id, "user_color", polygonColorRef.current)
        }

        // GeoJSON polygon coordinates: [[[lng, lat], [lng, lat], ...]]
        const coordinates = feature.geometry.coordinates
        onPolygonDrawnRef.current?.(currentZoneId, coordinates)

        // Clear the temporary drawn polygon (we'll re-render from saved data)
        if (drawRef.current) drawRef.current.deleteAll()
      })

      // Listen for polygon updates (when admin edits an existing polygon)
      map.on("draw.update", (e) => {
        const feature = e.features?.[0]
        if (!feature || feature.geometry?.type !== "Polygon") return

        const currentZoneId = selectedZoneIdRef.current
        if (!currentZoneId) return

        const coordinates = feature.geometry.coordinates
        onPolygonDrawnRef.current?.(currentZoneId, coordinates)
      })
    })

    return () => {
      mapRef.current = null
      drawRef.current = null
      map.remove()
    }
  }, [])

  const zonesRef = useRef(zones)
  useEffect(() => {
    zonesRef.current = zones
  })

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const apply = () => {
      const currentZones = zonesRef.current
      const circlesSrc = map.getSource("zones")
      if (circlesSrc) circlesSrc.setData(buildFeatureCollection(currentZones, selectedZoneId))
      const polygonsSrc = map.getSource("zone-polygons")
      if (polygonsSrc) polygonsSrc.setData(buildPolygonCollection(currentZones, selectedZoneId))
    }
    if (map.isStyleLoaded()) apply()
    else map.once("load", apply)
  }, [selectedZoneId, dataUpdatedAt, zones])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !flyTo) return
    const { lng, lat, zoom } = flyTo
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return
    const run = () => {
      map.flyTo({
        center: [lng, lat],
        zoom: Number.isFinite(zoom) ? zoom : 10,
        speed: 1.4,
        curve: 1.6,
        essential: true,
      })
    }
    if (map.isStyleLoaded()) run()
    else map.once("load", run)
  }, [flyTo?.lng, flyTo?.lat, flyTo?.zoom, flyTo?.key])

  if (!TOKEN) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-md border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600">
        <div className="max-w-md text-center">
          <p className="font-semibold text-slate-800">Mapbox token missing</p>
          <p className="mt-2">
            Set <code className="rounded bg-slate-200 px-1">VITE_MAPBOX_TOKEN</code> in
            <code className="ml-1 rounded bg-slate-200 px-1">frontend/.env</code> and restart the dev server.
          </p>
        </div>
      </div>
    )
  }

  return <div ref={containerRef} className="h-full w-full rounded-md" />
}
