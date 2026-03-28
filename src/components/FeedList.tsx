import type { FeedConfig } from '../lib/gtfs-types'
import { FeedCard } from './FeedCard'

interface FeedListProps {
  feeds: FeedConfig[]
  onPrefixChange: (id: string, prefix: string) => void
  onRemove: (id: string) => void
  disabled?: boolean
}

export function FeedList({ feeds, onPrefixChange, onRemove, disabled }: FeedListProps) {
  if (feeds.length === 0) return null

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {feeds.map((feed, i) => (
        <FeedCard
          key={feed.id}
          feed={feed}
          index={i}
          onPrefixChange={onPrefixChange}
          onRemove={onRemove}
          disabled={disabled}
        />
      ))}
    </div>
  )
}
