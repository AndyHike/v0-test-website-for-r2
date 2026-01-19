'use client'

import { useEffect, useState } from 'react'
import { ImageIcon, RefreshCw } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface FileData {
  id: string
  fileName: string
  originalName: string
  fileSize: string
  fileSizeKB: string
  url: string
  createdAt: string
}

export function FilesList({ refreshTrigger }: { refreshTrigger?: number }) {
  const [files, setFiles] = useState<FileData[]>([])
  const [loading, setLoading] = useState(true)

  const fetchFiles = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/files')
      
      if (!response.ok) {
        console.error('[v0] Files fetch failed:', response.status, response.statusText)
        return
      }
      
      const data = await response.json()
      setFiles(data.files || [])
    } catch (error) {
      console.error('[v0] Failed to fetch files:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFiles()
  }, [refreshTrigger])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5" />
            Завантажені файли
          </div>
          <Button
            size="icon"
            variant="ghost"
            onClick={fetchFiles}
            className="h-8 w-8"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-sm text-muted-foreground">Завантаження...</p>
        ) : files.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Файли ще не завантажені
          </p>
        ) : (
          <div className="space-y-2">
            {files.map((file) => (
              <div
                key={file.id}
                className="flex items-center gap-3 p-2 rounded-md border bg-card hover:bg-accent/50 transition-colors"
              >
                <img
                  src={file.url || "/placeholder.svg"}
                  alt={file.originalName}
                  className="w-12 h-12 object-cover rounded"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {file.originalName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {file.fileSizeKB} KB
                  </p>
                </div>
                <a
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-primary hover:underline"
                >
                  Відкрити
                </a>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
