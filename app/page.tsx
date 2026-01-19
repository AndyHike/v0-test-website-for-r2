'use client'

import { useState } from 'react'
import { Database, CloudUpload } from 'lucide-react'
import { UploadZone } from '@/components/upload-zone'
import { QuotaDisplay } from '@/components/quota-display'
import { FilesList } from '@/components/files-list'
import { Toaster } from '@/components/ui/toaster'

export default function HomePage() {
  const [refreshKey, setRefreshKey] = useState(0)

  const handleUploadSuccess = () => {
    // Оновити всі компоненти після успішного завантаження
    setRefreshKey((prev) => prev + 1)
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-6xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <CloudUpload className="h-10 w-10 text-primary" />
            <h1 className="text-4xl font-bold text-foreground">
              R2 Storage Tester
            </h1>
          </div>
          <p className="text-muted-foreground text-balance">
            Тестування інтеграції Cloudflare R2, PostgreSQL та системи квот
          </p>
        </div>

        {/* Connection Status */}
        <div className="mb-8 p-4 bg-card border rounded-lg">
          <div className="flex items-center gap-2 text-sm">
            <Database className="h-4 w-4 text-primary" />
            <span className="font-medium">Підключення:</span>
            <span className="text-muted-foreground">
              PostgreSQL + Cloudflare R2 (S3 API)
            </span>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Upload Section */}
          <div className="lg:col-span-2 space-y-6">
            <div>
              <h2 className="text-xl font-semibold mb-4">
                Завантаження зображень
              </h2>
              <UploadZone onUploadSuccess={handleUploadSuccess} />
            </div>

            {/* Files List */}
            <FilesList refreshTrigger={refreshKey} />
          </div>

          {/* Quota Section */}
          <div>
            <h2 className="text-xl font-semibold mb-4">Квота сховища</h2>
            <QuotaDisplay refreshTrigger={refreshKey} />

            {/* Info Card */}
            <div className="mt-6 p-4 bg-muted/50 rounded-lg space-y-3">
              <h3 className="font-medium text-sm">Як це працює:</h3>
              <ul className="text-xs text-muted-foreground space-y-2">
                <li>
                  ✓ Зображення автоматично конвертуються у .webp (quality: 80)
                </li>
                <li>✓ Перевірка квоти перед завантаженням</li>
                <li>✓ Завантаження у R2 через S3 API</li>
                <li>✓ Оновлення лічильника після успіху</li>
                <li>✓ Збереження метаданих у PostgreSQL</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <Toaster />
    </div>
  )
}
