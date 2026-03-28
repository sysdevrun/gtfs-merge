import { Card, CardHeader, CardTitle, CardContent } from './ui/card'
import { Alert } from './ui/alert'
import { Button } from './ui/button'
import type { MergeResult } from '../lib/gtfs-types'

interface MergePreviewProps {
  result: MergeResult
  onDownload: () => void
}

export function MergePreview({ result, onDownload }: MergePreviewProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Merge Result</CardTitle>
        <Button onClick={onDownload}>Download Merged GTFS</Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {result.warnings.length > 0 && (
          <Alert variant="destructive">
            <p className="mb-1 font-medium">Warnings ({result.warnings.length})</p>
            <ul className="list-inside list-disc space-y-0.5 text-xs">
              {result.warnings.slice(0, 20).map((w, i) => (
                <li key={i}>{w}</li>
              ))}
              {result.warnings.length > 20 && (
                <li>...and {result.warnings.length - 20} more</li>
              )}
            </ul>
          </Alert>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left">
                <th className="pb-2 font-medium text-slate-500">File</th>
                <th className="pb-2 text-right font-medium text-slate-500">Rows</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(result.stats)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([file, count]) => (
                  <tr key={file} className="border-b border-slate-100">
                    <td className="py-1.5 font-mono text-xs">{file}</td>
                    <td className="py-1.5 text-right font-mono text-xs">
                      {count.toLocaleString()}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
