/** GTFS file ID field definitions: which columns are "own" IDs vs "reference" IDs */
export const GTFS_ID_FIELDS: Record<string, { ownIds: string[]; refIds: string[] }> = {
  'agency.txt': { ownIds: ['agency_id'], refIds: [] },
  'stops.txt': { ownIds: ['stop_id'], refIds: ['parent_station', 'level_id'] },
  'routes.txt': { ownIds: ['route_id'], refIds: ['agency_id'] },
  'trips.txt': { ownIds: ['trip_id'], refIds: ['route_id', 'service_id', 'shape_id'] },
  'stop_times.txt': { ownIds: [], refIds: ['trip_id', 'stop_id'] },
  'calendar.txt': { ownIds: ['service_id'], refIds: [] },
  'calendar_dates.txt': { ownIds: [], refIds: ['service_id'] },
  'shapes.txt': { ownIds: [], refIds: ['shape_id'] },
  'frequencies.txt': { ownIds: [], refIds: ['trip_id'] },
  'transfers.txt': {
    ownIds: [],
    refIds: ['from_stop_id', 'to_stop_id', 'from_route_id', 'to_route_id', 'from_trip_id', 'to_trip_id'],
  },
  'pathways.txt': { ownIds: ['pathway_id'], refIds: ['from_stop_id', 'to_stop_id'] },
  'levels.txt': { ownIds: ['level_id'], refIds: [] },
  'fare_attributes.txt': { ownIds: ['fare_id'], refIds: ['agency_id'] },
  'fare_rules.txt': { ownIds: [], refIds: ['fare_id', 'route_id'] },
  'attributions.txt': { ownIds: ['attribution_id'], refIds: ['agency_id', 'route_id', 'trip_id'] },
  'feed_info.txt': { ownIds: [], refIds: [] },
}

/** All ID columns that need prefixing for a given file */
export function getAllIdColumns(fileName: string): string[] {
  const entry = GTFS_ID_FIELDS[fileName]
  if (!entry) return []
  return [...entry.ownIds, ...entry.refIds]
}

/** Stats about a single parsed GTFS feed */
export interface FeedInfo {
  name: string
  fileCounts: Record<string, number>
  stops: Array<{ lat: number; lon: number; name: string }>
  shapes: Array<{ shapeId: string; lat: number; lon: number; seq: number }>
  agencyNames: string[]
}

/** Configuration for a feed to be merged */
export interface FeedConfig {
  id: string
  name: string
  prefix: string
  zipData: ArrayBuffer
  info: FeedInfo
}

/** Result of a merge operation */
export interface MergeResult {
  zipData: ArrayBuffer
  stats: Record<string, number>
  warnings: string[]
}

/** Colors for distinguishing feeds on the map */
export const FEED_COLORS = [
  '#e74c3c', '#3498db', '#2ecc71', '#f39c12',
  '#9b59b6', '#1abc9c', '#e67e22', '#34495e',
]
