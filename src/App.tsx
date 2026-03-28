import { useState, useCallback } from 'react'
import { useGtfsWorker } from './hooks/useGtfsWorker'
import { FileUpload } from './components/FileUpload'
import { FeedList } from './components/FeedList'
import { MapPreview } from './components/MapPreview'
import { MergePreview } from './components/MergePreview'
import { Button } from './components/ui/button'
import { Progress } from './components/ui/progress'
import { Alert } from './components/ui/alert'
import type { FeedConfig, MergeResult } from './lib/gtfs-types'

function App() {
  const workerApi = useGtfsWorker()
  const [feeds, setFeeds] = useState<FeedConfig[]>([])
  const [loading, setLoading] = useState(false)
  const [merging, setMerging] = useState(false)
  const [mergeResult, setMergeResult] = useState<MergeResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      const api = workerApi.current
      if (!api) return

      setLoading(true)
      setError(null)

      try {
        const newFeeds: FeedConfig[] = []
        for (const file of files) {
          const data = await file.arrayBuffer()
          const info = await api.parseFeed(data, file.name)
          const prefix = file.name.replace(/\.zip$/i, '').replace(/[^a-zA-Z0-9_-]/g, '_')
          newFeeds.push({
            id: crypto.randomUUID(),
            name: file.name,
            prefix,
            zipData: data,
            info,
          })
        }
        setFeeds((prev) => [...prev, ...newFeeds])
        setMergeResult(null)
      } catch (err) {
        setError(`Failed to parse feed: ${err instanceof Error ? err.message : String(err)}`)
      } finally {
        setLoading(false)
      }
    },
    [workerApi],
  )

  const handlePrefixChange = useCallback((id: string, prefix: string) => {
    setFeeds((prev) => prev.map((f) => (f.id === id ? { ...f, prefix } : f)))
    setMergeResult(null)
  }, [])

  const handleRemove = useCallback((id: string) => {
    setFeeds((prev) => prev.filter((f) => f.id !== id))
    setMergeResult(null)
  }, [])

  const handleMerge = useCallback(async () => {
    const api = workerApi.current
    if (!api || feeds.length < 2) return

    // Validate prefixes
    const prefixes = feeds.map((f) => f.prefix.trim())
    if (prefixes.some((p) => p === '')) {
      setError('All feeds must have a non-empty prefix')
      return
    }
    const uniquePrefixes = new Set(prefixes)
    if (uniquePrefixes.size !== prefixes.length) {
      setError('All feed prefixes must be unique')
      return
    }

    setMerging(true)
    setError(null)

    try {
      const result = await api.mergeFeeds(
        feeds.map((f) => ({ prefix: f.prefix.trim(), zipData: f.zipData })),
      )
      setMergeResult(result)
    } catch (err) {
      setError(`Merge failed: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setMerging(false)
    }
  }, [workerApi, feeds])

  const handleDownload = useCallback(() => {
    if (!mergeResult) return
    const blob = new Blob([mergeResult.zipData], { type: 'application/zip' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'merged-gtfs.zip'
    a.click()
    URL.revokeObjectURL(url)
  }, [mergeResult])

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">GTFS Merge</h1>
        <p className="text-sm text-slate-500">
          Upload multiple GTFS feeds, configure ID prefixes, and merge them into a single file.
        </p>
      </header>

      <div className="space-y-6">
        <FileUpload onFilesSelected={handleFilesSelected} disabled={loading || merging} />

        {loading && (
          <div className="space-y-2">
            <p className="text-sm text-slate-500">Parsing feeds...</p>
            <Progress value={undefined} className="animate-pulse" />
          </div>
        )}

        {error && (
          <Alert variant="destructive">{error}</Alert>
        )}

        <FeedList
          feeds={feeds}
          onPrefixChange={handlePrefixChange}
          onRemove={handleRemove}
          disabled={merging}
        />

        {feeds.length > 0 && <MapPreview feeds={feeds} />}

        {feeds.length >= 2 && !mergeResult && (
          <div className="flex justify-center">
            <Button size="lg" onClick={handleMerge} disabled={merging}>
              {merging ? 'Merging...' : `Merge ${feeds.length} Feeds`}
            </Button>
          </div>
        )}

        {merging && (
          <div className="space-y-2">
            <p className="text-sm text-slate-500">Merging feeds...</p>
            <Progress value={undefined} className="animate-pulse" />
          </div>
        )}

        {mergeResult && (
          <MergePreview result={mergeResult} onDownload={handleDownload} />
        )}
      </div>
    </div>
  )
}

export default App
