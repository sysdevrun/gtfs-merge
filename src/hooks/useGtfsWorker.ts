import { useRef, useEffect } from 'react'
import * as Comlink from 'comlink'
import type { GtfsWorkerApi } from '../worker/gtfs-worker'

export function useGtfsWorker() {
  const workerRef = useRef<Worker | null>(null)
  const apiRef = useRef<Comlink.Remote<GtfsWorkerApi> | null>(null)

  useEffect(() => {
    const worker = new Worker(new URL('../worker/gtfs-worker.ts', import.meta.url), {
      type: 'module',
    })
    workerRef.current = worker
    apiRef.current = Comlink.wrap<GtfsWorkerApi>(worker)

    return () => {
      worker.terminate()
    }
  }, [])

  return apiRef
}
