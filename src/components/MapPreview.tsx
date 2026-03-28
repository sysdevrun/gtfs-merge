import { useEffect, useMemo, useRef } from 'react'
import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip, useMap } from 'react-leaflet'
import type { LatLngBoundsExpression } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { FeedConfig } from '../lib/gtfs-types'
import { FEED_COLORS } from '../lib/gtfs-types'

interface MapPreviewProps {
  feeds: FeedConfig[]
}

function FitBounds({ bounds }: { bounds: LatLngBoundsExpression | null }) {
  const map = useMap()
  useEffect(() => {
    if (bounds) {
      map.fitBounds(bounds, { padding: [30, 30] })
    }
  }, [map, bounds])
  return null
}

export function MapPreview({ feeds }: MapPreviewProps) {
  const prevBoundsKey = useRef('')

  const allPoints = useMemo(() => {
    const pts: Array<[number, number]> = []
    for (const feed of feeds) {
      for (const s of feed.info.stops) {
        pts.push([s.lat, s.lon])
      }
    }
    return pts
  }, [feeds])

  const bounds = useMemo<LatLngBoundsExpression | null>(() => {
    if (allPoints.length === 0) return null
    const lats = allPoints.map((p) => p[0])
    const lons = allPoints.map((p) => p[1])
    return [
      [Math.min(...lats), Math.min(...lons)],
      [Math.max(...lats), Math.max(...lons)],
    ]
  }, [allPoints])

  const boundsKey = bounds ? JSON.stringify(bounds) : ''
  const shouldFit = boundsKey !== prevBoundsKey.current
  if (shouldFit) prevBoundsKey.current = boundsKey

  const shapes = useMemo(() => {
    const result: Array<{ feedIdx: number; positions: Array<[number, number]> }> = []
    for (let fi = 0; fi < feeds.length; fi++) {
      const feed = feeds[fi]!
      const grouped = new Map<string, Array<{ lat: number; lon: number; seq: number }>>()
      for (const s of feed.info.shapes) {
        if (!grouped.has(s.shapeId)) grouped.set(s.shapeId, [])
        grouped.get(s.shapeId)!.push(s)
      }
      for (const pts of grouped.values()) {
        pts.sort((a, b) => a.seq - b.seq)
        result.push({ feedIdx: fi, positions: pts.map((p) => [p.lat, p.lon]) })
      }
    }
    return result
  }, [feeds])

  if (allPoints.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-400">
        Upload GTFS feeds to see stops on the map
      </div>
    )
  }

  return (
    <div className="h-80 overflow-hidden rounded-lg border border-slate-200">
      <MapContainer
        center={allPoints[0] ?? [0, 0]}
        zoom={10}
        className="h-full w-full"
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {shouldFit && <FitBounds bounds={bounds} />}

        {shapes.map((shape, i) => (
          <Polyline
            key={`shape-${i}`}
            positions={shape.positions}
            pathOptions={{
              color: FEED_COLORS[shape.feedIdx % FEED_COLORS.length],
              weight: 2,
              opacity: 0.5,
            }}
          />
        ))}

        {feeds.map((feed, fi) =>
          feed.info.stops.map((stop, si) => (
            <CircleMarker
              key={`${feed.id}-${si}`}
              center={[stop.lat, stop.lon]}
              radius={3}
              pathOptions={{
                color: FEED_COLORS[fi % FEED_COLORS.length],
                fillColor: FEED_COLORS[fi % FEED_COLORS.length],
                fillOpacity: 0.7,
                weight: 1,
              }}
            >
              <Tooltip>
                <span className="text-xs">
                  <strong>{feed.name}</strong>: {stop.name}
                </span>
              </Tooltip>
            </CircleMarker>
          )),
        )}
      </MapContainer>
    </div>
  )
}
