import { Card, CardHeader, CardTitle, CardContent } from './ui/card'
import { Badge } from './ui/badge'
import { Button } from './ui/button'
import type { FeedConfig } from '../lib/gtfs-types'
import { FEED_COLORS } from '../lib/gtfs-types'

interface FeedCardProps {
  feed: FeedConfig
  index: number
  onPrefixChange: (id: string, prefix: string) => void
  onRemove: (id: string) => void
  disabled?: boolean
}

export function FeedCard({ feed, index, onPrefixChange, onRemove, disabled }: FeedCardProps) {
  const color = FEED_COLORS[index % FEED_COLORS.length]!

  return (
    <Card className="relative">
      <div className="absolute left-0 top-0 h-full w-1 rounded-l-lg" style={{ backgroundColor: color }} />
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-base truncate pr-2">{feed.name}</CardTitle>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onRemove(feed.id)}
          disabled={disabled}
          className="h-7 w-7 p-0 text-slate-400 hover:text-red-500"
        >
          &times;
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">ID Prefix</label>
          <input
            type="text"
            value={feed.prefix}
            onChange={(e) => onPrefixChange(feed.id, e.target.value)}
            disabled={disabled}
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-slate-500 focus:outline-none focus:ring-1 focus:ring-slate-500 disabled:opacity-50"
            placeholder="e.g. feed1"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {feed.info.agencyNames.map((name) => (
            <Badge key={name} variant="secondary" className="text-xs">
              {name}
            </Badge>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-600">
          {Object.entries(feed.info.fileCounts).map(([file, count]) => (
            <div key={file} className="flex justify-between">
              <span className="text-slate-400">{file.replace('.txt', '')}</span>
              <span className="font-mono">{count.toLocaleString()}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
