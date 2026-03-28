import { useCallback, useRef, useState } from 'react'
import { Card, CardContent } from './ui/card'
import { Button } from './ui/button'

interface FileUploadProps {
  onFilesSelected: (files: File[]) => void
  disabled?: boolean
}

export function FileUpload({ onFilesSelected, disabled }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      if (disabled) return

      const files = Array.from(e.dataTransfer.files).filter((f) => f.name.endsWith('.zip'))
      if (files.length > 0) onFilesSelected(files)
    },
    [onFilesSelected, disabled],
  )

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files ?? [])
      if (files.length > 0) onFilesSelected(files)
      if (inputRef.current) inputRef.current.value = ''
    },
    [onFilesSelected],
  )

  return (
    <Card
      className={`border-2 border-dashed transition-colors ${
        isDragging ? 'border-slate-400 bg-slate-50' : 'border-slate-300'
      } ${disabled ? 'opacity-50' : 'cursor-pointer'}`}
      onDragOver={(e) => {
        e.preventDefault()
        if (!disabled) setIsDragging(true)
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      onClick={() => !disabled && inputRef.current?.click()}
    >
      <CardContent className="flex flex-col items-center justify-center py-10 text-center">
        <svg className="mb-3 h-10 w-10 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 16V4m0 0l-4 4m4-4l4 4m-12 8h16" />
        </svg>
        <p className="mb-1 text-sm font-medium text-slate-700">
          Drop GTFS ZIP files here or click to browse
        </p>
        <p className="text-xs text-slate-500">Accepts .zip files containing GTFS data</p>
        <Button variant="outline" size="sm" className="mt-3" disabled={disabled}>
          Select Files
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept=".zip"
          multiple
          className="hidden"
          onChange={handleFileInput}
        />
      </CardContent>
    </Card>
  )
}
