'use client'

import { useEffect, useState } from 'react'
import { HardDrive, RefreshCw } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'

interface QuotaData {
  used: string
  limit: string
  usedMB: string
  limitMB: string
  percentage: string
}

export function QuotaDisplay({ refreshTrigger }: { refreshTrigger?: number }) {
  const [quota, setQuota] = useState<QuotaData | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchQuota = async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/quota')
      
      if (!response.ok) {
        console.error('[v0] Quota fetch failed:', response.status, response.statusText)
        return
      }
      
      const data = await response.json()
      setQuota(data)
    } catch (error) {
      console.error('[v0] Failed to fetch quota:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchQuota()
  }, [refreshTrigger])

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="h-5 w-5" />
            Місце сховища
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Завантаження...</p>
        </CardContent>
      </Card>
    )
  }

  if (!quota) {
    return null
  }

  const percentage = parseFloat(quota.percentage)
  const isNearLimit = percentage > 80

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HardDrive className="h-5 w-5" />
            Місце сховища
          </div>
          <Button
            size="icon"
            variant="ghost"
            onClick={fetchQuota}
            className="h-8 w-8"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Використано</span>
            <span className="font-medium">
              {quota.usedMB} MB / {quota.limitMB} MB
            </span>
          </div>
          <Progress
            value={percentage}
            className={isNearLimit ? 'bg-destructive/20' : ''}
          />
          <p className="text-xs text-muted-foreground text-right">
            {quota.percentage}% заповнено
          </p>
        </div>

        {isNearLimit && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-md p-3">
            <p className="text-xs text-destructive">
              Увага: Ви використали більше 80% доступного місця
            </p>
          </div>
        )}

        <div className="pt-2 border-t space-y-1 text-xs text-muted-foreground">
          <div className="flex justify-between">
            <span>Вільно:</span>
            <span className="font-medium">
              {(parseFloat(quota.limitMB) - parseFloat(quota.usedMB)).toFixed(
                2
              )}{' '}
              MB
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
