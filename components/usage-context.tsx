"use client"

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react'
import { useAuth } from '@/components/auth-provider'
import { usageService, UsageStatus } from '@/lib/usage-service'

interface UsageContextType {
  usageStatus: UsageStatus | null
  loading: boolean
  refreshUsage: () => Promise<void>
}

const UsageContext = createContext<UsageContextType | undefined>(undefined)

export function UsageProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [usageStatus, setUsageStatus] = useState<UsageStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [hasInitialized, setHasInitialized] = useState(false)
  const [lastRefreshTime, setLastRefreshTime] = useState<number>(0)
  const [consecutiveFailures, setConsecutiveFailures] = useState(0)

  const refreshUsage = useCallback(async (retryCount = 0) => {
    if (!user) {
      console.log('🚫 No user found, setting usage to null')
      setUsageStatus(null)
      setLoading(false)
      setHasInitialized(true)
      return
    }

    // Rate limiting: don't refresh too frequently
    const now = Date.now()
    if (now - lastRefreshTime < 5000 && retryCount === 0) { // 5 second cooldown
      console.log('⏳ Rate limiting: too soon to refresh usage')
      return
    }

    // If we've had too many consecutive failures, use cached/default values
    if (consecutiveFailures >= 3 && retryCount === 0) {
      console.log('🚫 Too many consecutive failures, using cached values')
      const defaultStatus = {
        messagesUsed: 0,
        videoSessionsUsed: 0,
        messagesRemaining: 5,
        videoSessionsRemaining: 2,
        canSendMessage: true,
        canUseVideo: true,
        subscriptionTier: 'free'
      }
      setUsageStatus(defaultStatus)
      setLoading(false)
      setHasInitialized(true)
      return
    }

    try {
      setLoading(true)
      setLastRefreshTime(now)
      console.log(`🔄 Refreshing usage for user: ${user.id} (attempt ${retryCount + 1})`)
      
      // Add timeout wrapper for the entire operation
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Usage refresh timeout')), 20000)
      )

      const statusPromise = usageService.getUsageStatus(user.id)
      const status = await Promise.race([statusPromise, timeoutPromise])
      
      console.log('✅ Usage status loaded:', status)
      setUsageStatus(status)
      setConsecutiveFailures(0) // Reset failure count on success
    } catch (error) {
      console.error('❌ Error refreshing usage:', error)
      setConsecutiveFailures(prev => prev + 1)
      
      // Retry logic for network errors
      if (retryCount < 2 && (error instanceof Error && (error.message.includes('timeout') || error.message.includes('network')))) {
        console.log(`🔄 Retrying usage refresh (${retryCount + 1}/2)...`)
        setTimeout(() => refreshUsage(retryCount + 1), 1000 * (retryCount + 1)) // Exponential backoff
        return
      }
      
      // Set default values on error to prevent infinite loading
      const defaultStatus = {
        messagesUsed: 0,
        videoSessionsUsed: 0,
        messagesRemaining: 5,
        videoSessionsRemaining: 2,
        canSendMessage: true,
        canUseVideo: true,
        subscriptionTier: 'free'
      }
      console.log('🔄 Setting default usage status:', defaultStatus)
      setUsageStatus(defaultStatus)
    } finally {
      setLoading(false)
      setHasInitialized(true)
    }
  }, [user, lastRefreshTime, consecutiveFailures])

  // Only load once when user changes (page reload or login)
  // Usage tracking refreshes ONLY on:
  // 1. Page reload (when user changes and not initialized)
  // 2. When sending chat messages (called explicitly from training interface)
  useEffect(() => {
    if (user && !hasInitialized) {
      console.log('🔄 Initial usage load for user:', user.id)
      refreshUsage()
    } else if (!user && hasInitialized) {
      console.log('🚫 User logged out, clearing usage')
      setUsageStatus(null)
      setLoading(false)
      setHasInitialized(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, hasInitialized]) // refreshUsage is stable via useCallback with proper deps

  // Fallback: if loading takes too long, show default values
  useEffect(() => {
    if (loading && user) {
      const timeout = setTimeout(() => {
        console.log('⏰ Usage loading timeout, showing default values')
        setUsageStatus({
          messagesUsed: 0,
          videoSessionsUsed: 0,
          messagesRemaining: 5,
          videoSessionsRemaining: 2,
          canSendMessage: true,
          canUseVideo: true,
          subscriptionTier: 'free'
        })
        setLoading(false)
        setHasInitialized(true)
      }, 25000) // 25 second timeout (increased from 3s)
      
      return () => clearTimeout(timeout)
    }
  }, [loading, user])

  // Block page rendering until initial usage data is loaded (on page reload only)
  // Conditions for blocking:
  // 1. User must be authenticated (user exists)
  // 2. Initial load not yet completed (!hasInitialized)
  // 3. Currently loading usage data (loading = true)
  // After initial load (hasInitialized = true), always show children even if refreshing
  // If no user, allow page to render (for unauthenticated pages)
  if (user && !hasInitialized && loading) {
    return (
      <UsageContext.Provider value={{ usageStatus, loading, refreshUsage }}>
        <div className="flex items-center justify-center min-h-screen bg-background">
          <div className="text-center space-y-4 p-8">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">Loading usage data...</h3>
              <p className="text-sm text-muted-foreground">
                Please wait for a moment
              </p>
            </div>
          </div>
        </div>
      </UsageContext.Provider>
    )
  }

  return (
    <UsageContext.Provider value={{ usageStatus, loading, refreshUsage }}>
      {children}
    </UsageContext.Provider>
  )
}

export function useUsage() {
  const context = useContext(UsageContext)
  if (context === undefined) {
    throw new Error('useUsage must be used within a UsageProvider')
  }
  return context
}
