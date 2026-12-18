"use client"

import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { useUsage } from '@/components/usage-context'
import { MessageSquare, Video, Clock, AlertTriangle } from 'lucide-react'

interface UsageCounterProps {
  className?: string
}

export function UsageCounter({ className }: UsageCounterProps) {
  const { usageStatus, loading } = useUsage()

  if (loading) {
    return null
  }

  if (!usageStatus) {
    return (
      <Card className={className}>
        <CardContent className="p-4">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            Loading usage...
          </div>
        </CardContent>
      </Card>
    )
  }

  const messagesProgress = usageStatus.messagesUsed / (usageStatus.messagesUsed + usageStatus.messagesRemaining) * 100
  const videoProgress = usageStatus.videoSessionsUsed / (usageStatus.videoSessionsUsed + usageStatus.videoSessionsRemaining) * 100

  return (
    <Card className={className}>
      <CardContent className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">Daily Usage</h3>
          <Badge variant="secondary" className="text-xs">
            Free Plan
          </Badge>
        </div>

        {/* Messages Usage */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-blue-500" />
              <span>Messages</span>
            </div>
            <div className="flex items-center gap-2">
              <span className={usageStatus.canSendMessage ? 'text-green-600' : 'text-red-600'}>
                {usageStatus.messagesUsed} / {usageStatus.messagesUsed + usageStatus.messagesRemaining}
              </span>
              {!usageStatus.canSendMessage && (
                <AlertTriangle className="h-4 w-4 text-red-500" />
              )}
            </div>
          </div>
          <Progress 
            value={messagesProgress} 
            className="h-2"
            indicatorClassName={usageStatus.canSendMessage ? 'bg-blue-500' : 'bg-red-500'}
          />
        </div>

        {/* Video Usage */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <Video className="h-4 w-4 text-purple-500" />
              <span>Video Sessions</span>
            </div>
            <div className="flex items-center gap-2">
              <span className={usageStatus.videoSessionsRemaining > 0 ? 'text-green-600' : 'text-red-600'}>
                {usageStatus.videoSessionsUsed} / {usageStatus.videoSessionsUsed + usageStatus.videoSessionsRemaining}
              </span>
              {usageStatus.videoSessionsRemaining === 0 && (
                <AlertTriangle className="h-4 w-4 text-red-500" />
              )}
            </div>
          </div>
          <Progress 
            value={videoProgress} 
            className="h-2"
            indicatorClassName={usageStatus.videoSessionsRemaining > 0 ? 'bg-purple-500' : 'bg-red-500'}
          />
        </div>

        {/* Usage Warnings */}
        {(!usageStatus.canSendMessage || usageStatus.videoSessionsRemaining === 0) && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2 text-sm text-red-700">
              <AlertTriangle className="h-4 w-4" />
              <span className="font-medium">Daily limit reached</span>
            </div>
            <p className="text-xs text-red-600 mt-1">
              Your daily usage limit has been reached. Upgrade to Pro for higher limits.
            </p>
          </div>
        )}

        {/* Upgrade Prompt */}
        {(usageStatus.messagesRemaining <= 1 || usageStatus.videoSessionsRemaining <= 1) && 
         usageStatus.canSendMessage && usageStatus.videoSessionsRemaining > 0 && (
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center gap-2 text-sm text-blue-700">
              <Clock className="h-4 w-4" />
              <span className="font-medium">Running low</span>
            </div>
            <p className="text-xs text-blue-600 mt-1">
              You're running low on daily usage. Consider upgrading for more capacity.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
