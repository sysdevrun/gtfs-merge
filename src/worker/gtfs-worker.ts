import * as Comlink from 'comlink'
import { parseFeed, mergeFeeds } from './gtfs-merger'
import type { FeedInfo, MergeResult } from '../lib/gtfs-types'

const api = {
  async parseFeed(zipData: ArrayBuffer, name: string): Promise<FeedInfo> {
    return parseFeed(zipData, name)
  },

  async mergeFeeds(
    feeds: Array<{ prefix: string; zipData: ArrayBuffer }>,
  ): Promise<MergeResult> {
    return mergeFeeds(feeds)
  },
}

export type GtfsWorkerApi = typeof api

Comlink.expose(api)
