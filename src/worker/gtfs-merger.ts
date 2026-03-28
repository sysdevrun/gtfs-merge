import JSZip from 'jszip'
import Papa from 'papaparse'
import { GTFS_ID_FIELDS, getAllIdColumns } from '../lib/gtfs-types'
import type { FeedInfo, MergeResult } from '../lib/gtfs-types'

type CsvRow = Record<string, string>

/** Parse a GTFS ZIP and extract metadata */
export async function parseFeed(zipData: ArrayBuffer, name: string): Promise<FeedInfo> {
  const zip = await JSZip.loadAsync(zipData)
  const fileCounts: Record<string, number> = {}
  const stops: FeedInfo['stops'] = []
  const shapes: FeedInfo['shapes'] = []
  const agencyNames: string[] = []

  for (const [filename, file] of Object.entries(zip.files)) {
    if (file.dir) continue
    const baseName = filename.split('/').pop() ?? filename
    if (!baseName.endsWith('.txt')) continue

    const content = await file.async('text')
    const parsed = Papa.parse<CsvRow>(content.trim(), { header: true, skipEmptyLines: true })
    fileCounts[baseName] = parsed.data.length

    if (baseName === 'stops.txt') {
      for (const row of parsed.data) {
        const lat = parseFloat(row['stop_lat'] ?? '')
        const lon = parseFloat(row['stop_lon'] ?? '')
        if (!isNaN(lat) && !isNaN(lon)) {
          stops.push({ lat, lon, name: row['stop_name'] ?? '' })
        }
      }
    }

    if (baseName === 'shapes.txt') {
      for (const row of parsed.data) {
        const lat = parseFloat(row['shape_pt_lat'] ?? '')
        const lon = parseFloat(row['shape_pt_lon'] ?? '')
        const seq = parseInt(row['shape_pt_sequence'] ?? '0', 10)
        const shapeId = row['shape_id'] ?? ''
        if (!isNaN(lat) && !isNaN(lon) && shapeId) {
          shapes.push({ shapeId, lat, lon, seq })
        }
      }
    }

    if (baseName === 'agency.txt') {
      for (const row of parsed.data) {
        if (row['agency_name']) agencyNames.push(row['agency_name'])
      }
    }
  }

  return { name, fileCounts, stops, shapes, agencyNames }
}

/** Extract all .txt files from a GTFS ZIP, keyed by base filename */
async function extractTxtFiles(zipData: ArrayBuffer): Promise<Map<string, CsvRow[]>> {
  const zip = await JSZip.loadAsync(zipData)
  const files = new Map<string, CsvRow[]>()

  for (const [filename, file] of Object.entries(zip.files)) {
    if (file.dir) continue
    const baseName = filename.split('/').pop() ?? filename
    if (!baseName.endsWith('.txt')) continue

    const content = await file.async('text')
    const parsed = Papa.parse<CsvRow>(content.trim(), { header: true, skipEmptyLines: true })
    files.set(baseName, parsed.data)
  }

  return files
}

/** Prefix ID fields in a row */
function prefixRow(row: CsvRow, idColumns: string[], prefix: string): CsvRow {
  const result = { ...row }
  for (const col of idColumns) {
    if (col in result && result[col] !== undefined && result[col] !== '') {
      result[col] = `${prefix}_${result[col]}`
    }
  }
  return result
}

/** Ensure agency_id exists in agency.txt and routes.txt for single-agency feeds */
function ensureAgencyId(
  files: Map<string, CsvRow[]>,
  prefix: string,
): void {
  const agencies = files.get('agency.txt')
  if (!agencies || agencies.length === 0) return

  // If agency_id is missing or empty in a single-agency feed, fill it
  const needsId = agencies.length === 1 && (!agencies[0]!['agency_id'] || agencies[0]!['agency_id'] === '')
  if (!needsId) return

  const generatedId = prefix
  agencies[0]!['agency_id'] = generatedId

  // Also fill agency_id in routes if empty
  const routes = files.get('routes.txt')
  if (routes) {
    for (const route of routes) {
      if (!route['agency_id'] || route['agency_id'] === '') {
        route['agency_id'] = generatedId
      }
    }
  }
}

/** Merge multiple GTFS feeds into one */
export async function mergeFeeds(
  feeds: Array<{ prefix: string; zipData: ArrayBuffer }>,
): Promise<MergeResult> {
  const warnings: string[] = []
  const allFiles = new Map<string, CsvRow[]>()
  const seenIds = new Map<string, Set<string>>() // idType -> set of seen values

  // Parse all feeds
  const parsedFeeds: Array<{ prefix: string; files: Map<string, CsvRow[]> }> = []
  for (const feed of feeds) {
    const files = await extractTxtFiles(feed.zipData)
    ensureAgencyId(files, feed.prefix)
    parsedFeeds.push({ prefix: feed.prefix, files })
  }

  // Track which feed provides feed_info.txt (first one)
  let feedInfoSet = false

  for (const { prefix, files } of parsedFeeds) {
    for (const [fileName, rows] of files) {
      // feed_info.txt: take from first feed only
      if (fileName === 'feed_info.txt') {
        if (!feedInfoSet) {
          allFiles.set(fileName, [...rows])
          feedInfoSet = true
        }
        continue
      }

      const idFieldDef = GTFS_ID_FIELDS[fileName]
      const idColumns = getAllIdColumns(fileName)
      const ownIdColumns = idFieldDef?.ownIds ?? []

      if (!allFiles.has(fileName)) {
        allFiles.set(fileName, [])
      }
      const mergedRows = allFiles.get(fileName)!

      for (const row of rows) {
        const prefixed = idColumns.length > 0 ? prefixRow(row, idColumns, prefix) : row

        // Collision check on own IDs
        for (const ownCol of ownIdColumns) {
          const val = prefixed[ownCol]
          if (!val || val === '') continue

          if (!seenIds.has(ownCol)) {
            seenIds.set(ownCol, new Set())
          }
          const seen = seenIds.get(ownCol)!
          if (seen.has(val)) {
            warnings.push(`Duplicate ${ownCol}: "${val}" in ${fileName} (prefix: ${prefix})`)
          } else {
            seen.add(val)
          }
        }

        mergedRows.push(prefixed)
      }
    }
  }

  // Build the output ZIP
  const zip = new JSZip()
  const stats: Record<string, number> = {}

  for (const [fileName, rows] of allFiles) {
    if (rows.length === 0) continue

    // Collect all headers across all rows (union)
    const headerSet = new Set<string>()
    for (const row of rows) {
      for (const key of Object.keys(row)) {
        headerSet.add(key)
      }
    }
    const headers = Array.from(headerSet)

    const csv = Papa.unparse(rows, { columns: headers })
    zip.file(fileName, csv)
    stats[fileName] = rows.length
  }

  const zipData = await zip.generateAsync({ type: 'arraybuffer' })
  return { zipData, stats, warnings }
}
