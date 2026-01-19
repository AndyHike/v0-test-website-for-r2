'use client'

import React from "react"
import imageCompression from 'browser-image-compression'; // Import the imageCompression library

import { useState, useCallback } from 'react'
import { Upload, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'

interface UploadZoneProps {
  onUploadSuccess?: () => void
}

export function UploadZone({ onUploadSuccess }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const { toast } = useToast()

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    const file = e.dataTransfer.files[0]
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file)
      setPreview(URL.createObjectURL(file))
    } else {
      toast({
        title: 'Помилка',
        description: 'Будь ласка, виберіть зображення',
        variant: 'destructive',
      })
    }
  }, [toast])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && file.type.startsWith('image/')) {
      setSelectedFile(file)
      setPreview(URL.createObjectURL(file))
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    setIsUploading(true)

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      // Отримуємо текст відповіді один раз
      const responseText = await response.text()
      
      if (!response.ok) {
        let errorMessage = 'Щось пішло не так'
        let errorDetails = ''
        
        try {
          const data = JSON.parse(responseText)
          errorMessage = data.error || errorMessage
          errorDetails = data.details || ''
        } catch (parseError) {
          errorMessage = `HTTP ${response.status}: ${response.statusText}`
          errorDetails = responseText.substring(0, 200)
          console.error('[v0] Response parse error:', parseError)
          console.error('[v0] Response text:', responseText)
        }
        
        toast({
          title: 'Помилка завантаження',
          description: errorDetails ? `${errorMessage} (${errorDetails})` : errorMessage,
          variant: 'destructive',
        })
        return
      }

      // Парсимо успішну відповідь
      let data
      try {
        data = JSON.parse(responseText)
      } catch (parseError) {
        console.error('[v0] Success response parse error:', parseError)
        console.error('[v0] Response text:', responseText)
        toast({
          title: 'Увага',
          description: 'Файл можливо завантажено, але відповідь сервера некоректна',
          variant: 'default',
        })
        setPreview(null)
        setSelectedFile(null)
        onUploadSuccess?.()
        return
      }
      
      toast({
        title: 'Успішно завантажено!',
        description: `Файл ${data.file.fileName} збережено`,
      })
      setPreview(null)
      setSelectedFile(null)
      onUploadSuccess?.()
    } catch (error) {
      console.error('[v0] Upload failed:', error)
      const errorMsg = error instanceof Error ? error.message : 'Невідома помилка'
      toast({
        title: 'Помилка',
        description: `Не вдалося завантажити файл: ${errorMsg}`,
        variant: 'destructive',
      })
    } finally {
      setIsUploading(false)
    }
  }

  const clearSelection = () => {
    setPreview(null)
    setSelectedFile(null)
  }

  return (
    <div className="space-y-4">
      {!preview ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            isDragging
              ? 'border-primary bg-primary/5'
              : 'border-border bg-muted/20'
          }`}
        >
          <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-sm text-muted-foreground mb-2">
            Перетягніть зображення сюди або
          </p>
          <label>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
            <Button type="button" variant="outline" asChild>
              <span>Виберіть файл</span>
            </Button>
          </label>
        </div>
      ) : (
        <div className="border rounded-lg p-4 bg-card">
          <div className="flex items-start gap-4">
            <img
              src={preview || "/placeholder.svg"}
              alt="Preview"
              className="w-32 h-32 object-cover rounded-md"
            />
            <div className="flex-1 space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium text-sm">{selectedFile?.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {selectedFile &&
                      `${(selectedFile.size / 1024).toFixed(2)} KB`}
                  </p>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={clearSelection}
                  disabled={isUploading}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <Button
                onClick={handleUpload}
                disabled={isUploading}
                className="w-full"
              >
                {isUploading ? 'Завантаження...' : 'Завантажити у R2'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
