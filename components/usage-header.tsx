"use client"

import { useUsage } from '@/components/usage-context'
import { Badge } from '@/components/ui/badge'
import { MessageSquare, Video, AlertTriangle } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

export function UsageHeader() {
  const { usageStatus, loading } = useUsage()

  if (loading || !usageStatus) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1">
          <MessageSquare className="h-4 w-4 text-gray-400" />
          <Badge variant="secondary" className="text-xs px-1.5 py-0.5">
            Loading...
          </Badge>
        </div>
        <div className="flex items-center gap-1">
          <Video className="h-4 w-4 text-gray-400" />
          <Badge variant="secondary" className="text-xs px-1.5 py-0.5">
            Loading...
          </Badge>
        </div>
      </div>
    )
  }

  const messagesProgress = usageStatus.messagesUsed / (usageStatus.messagesUsed + usageStatus.messagesRemaining) * 100
  const videoProgress = usageStatus.videoSessionsUsed / (usageStatus.videoSessionsUsed + usageStatus.videoSessionsRemaining) * 100
  
  // Safe defaults to prevent errors
  const messagesUsed = usageStatus.messagesUsed || 0
  const messagesRemaining = usageStatus.messagesRemaining || 0
  const videoSessionsUsed = usageStatus.videoSessionsUsed || 0
  const videoSessionsRemaining = usageStatus.videoSessionsRemaining || 0
  const canSendMessage = usageStatus.canSendMessage ?? true
  const subscriptionTier = usageStatus.subscriptionTier || 'free'

  return (
    <TooltipProvider>
      <div className="flex items-center gap-2">
        {/* Messages Usage */}
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1">
              <MessageSquare className="h-4 w-4 text-blue-500" />
              <Badge 
                variant={canSendMessage ? "secondary" : "destructive"}
                className="text-xs px-1.5 py-0.5"
              >
                {messagesUsed}/{messagesUsed + messagesRemaining}
              </Badge>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Messages</span>
                <span className="text-sm">{messagesUsed}/{messagesUsed + messagesRemaining}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${canSendMessage ? 'bg-blue-500' : 'bg-red-500'}`}
                  style={{ width: `${messagesProgress}%` }}
                ></div>
              </div>
              {!canSendMessage && (
                <div className="flex items-center gap-1 text-red-500 text-xs">
                  <AlertTriangle className="h-3 w-3" />
                  <span>Daily limit reached</span>
                </div>
              )}
            </div>
          </TooltipContent>
        </Tooltip>

        {/* Video Usage */}
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1">
              <Video className="h-4 w-4 text-purple-500" />
              <Badge 
                variant={videoSessionsRemaining > 0 ? "secondary" : "destructive"}
                className="text-xs px-1.5 py-0.5"
              >
                {videoSessionsUsed}/{videoSessionsUsed + videoSessionsRemaining}
              </Badge>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Video Sessions</span>
                <span className="text-sm">{videoSessionsUsed}/{videoSessionsUsed + videoSessionsRemaining}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full ${videoSessionsRemaining > 0 ? 'bg-purple-500' : 'bg-red-500'}`}
                  style={{ width: `${videoProgress}%` }}
                ></div>
              </div>
              {videoSessionsRemaining === 0 && (
                <div className="flex items-center gap-1 text-red-500 text-xs">
                  <AlertTriangle className="h-3 w-3" />
                  <span>Daily limit reached</span>
                </div>
              )}
            </div>
          </TooltipContent>
        </Tooltip>

        {/* Plan Badge - Hidden on smaller screens */}
        <Badge variant="outline" className="text-xs px-1.5 py-0.5 hidden xl:inline-flex">
          {subscriptionTier.charAt(0).toUpperCase() + subscriptionTier.slice(1)} Plan
        </Badge>
      </div>
    </TooltipProvider>
  )
}
