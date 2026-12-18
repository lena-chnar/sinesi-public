import { createClientComponentClient, Database } from './supabase'

type User = Database['public']['Tables']['users']['Row']
type UsageTracking = Database['public']['Tables']['usage_tracking']['Row']

export interface UsageLimits {
  messagesLimit: number
  videoSessionsLimit: number
  subscriptionTier: string
}

export interface UsageStatus {
  messagesUsed: number
  videoSessionsUsed: number
  messagesRemaining: number
  videoSessionsRemaining: number
  canSendMessage: boolean
  canUseVideo: boolean
  subscriptionTier: string
}

export class UsageService {
  private supabase = createClientComponentClient()

  /**
   * Get user's usage limits based on subscription tier
   */
  async getUserLimits(userId: string): Promise<UsageLimits> {
    try {
      // Add timeout to prevent hanging
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('User limits request timeout')), 10000)
      )

      const queryPromise = this.supabase
        .from('users')
        .select('subscription_tier')
        .eq('id', userId)
        .single()

      const { data, error } = await Promise.race([queryPromise, timeoutPromise])

      if (error) {
        console.error('Error fetching user limits:', error)
        // If user doesn't exist, create them with default free tier
        if (error.code === 'PGRST116') {
          console.log('🔄 User not found, creating default user profile...')
          await this.createDefaultUser(userId)
        }
        // Default to free tier limits
        return {
          messagesLimit: 5,
          videoSessionsLimit: 2,
          subscriptionTier: 'free'
        }
      }

      const tier = data.subscription_tier || 'free'
      
      switch (tier) {
        case 'pro':
          return {
            messagesLimit: 50,
            videoSessionsLimit: 2,
            subscriptionTier: 'pro'
          }
        case 'enterprise':
          return {
            messagesLimit: 500,
            videoSessionsLimit: 2,
            subscriptionTier: 'enterprise'
          }
        default:
          return {
            messagesLimit: 5,
            videoSessionsLimit: 2,
            subscriptionTier: 'free'
          }
      }
    } catch (error) {
      console.error('Error in getUserLimits:', error)
      // Return default limits on any error
      return {
        messagesLimit: 5,
        videoSessionsLimit: 2,
        subscriptionTier: 'free'
      }
    }
  }

  /**
   * Create default user profile if user doesn't exist
   */
  private async createDefaultUser(userId: string): Promise<void> {
    try {
      const { error } = await this.supabase
        .from('users')
        .insert({
          id: userId,
          email: `${userId}@users.invalid`, // Placeholder until the auth trigger fills in the real address
          subscription_tier: 'free'
        })
      
      if (error) {
        console.error('Error creating default user:', error)
      } else {
        console.log('✅ Default user profile created')
      }
    } catch (error) {
      console.error('Error creating default user:', error)
    }
  }

  /**
   * Get today's usage for a user
   */
  async getTodayUsage(userId: string): Promise<UsageTracking | null> {
    try {
      const today = new Date().toISOString().split('T')[0]
      
      // Add timeout to prevent hanging
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Usage tracking request timeout')), 8000)
      )

      const queryPromise = this.supabase
        .from('usage_tracking')
        .select('*')
        .eq('user_id', userId)
        .eq('date', today)
        .single()

      const { data, error } = await Promise.race([queryPromise, timeoutPromise])

      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
        console.error('Error fetching today usage:', error)
        return null
      }

      return data
    } catch (error) {
      console.error('Error in getTodayUsage:', error)
      return null
    }
  }

  /**
   * Get comprehensive usage status for a user
   */
  async getUsageStatus(userId: string): Promise<UsageStatus> {
    try {
      // Add overall timeout for the entire operation
      const timeoutPromise = new Promise<never>((_, reject) => 
        setTimeout(() => reject(new Error('Usage status request timeout')), 15000)
      )

      const statusPromise = (async () => {
        const [limits, todayUsage] = await Promise.all([
          this.getUserLimits(userId),
          this.getTodayUsage(userId)
        ])

        const messagesUsed = todayUsage?.messages_sent || 0
        const videoSessionsUsed = todayUsage?.video_sessions_used || 0

        return {
          messagesUsed,
          videoSessionsUsed,
          messagesRemaining: Math.max(0, limits.messagesLimit - messagesUsed),
          videoSessionsRemaining: Math.max(0, limits.videoSessionsLimit - videoSessionsUsed),
          canSendMessage: messagesUsed < limits.messagesLimit,
          canUseVideo: videoSessionsUsed < limits.videoSessionsLimit,
          subscriptionTier: limits.subscriptionTier
        }
      })()

      return await Promise.race([statusPromise, timeoutPromise])
    } catch (error) {
      console.error('Error in getUsageStatus:', error)
      // Return safe default values on any error
      return {
        messagesUsed: 0,
        videoSessionsUsed: 0,
        messagesRemaining: 5,
        videoSessionsRemaining: 2,
        canSendMessage: true,
        canUseVideo: true,
        subscriptionTier: 'free'
      }
    }
  }

  /**
   * Check if user can send a message
   */
  async canSendMessage(userId: string): Promise<boolean> {
    const status = await this.getUsageStatus(userId)
    return status.canSendMessage
  }

  /**
   * Check if user can use video (start a new session)
   */
  async canUseVideo(userId: string): Promise<boolean> {
    const status = await this.getUsageStatus(userId)
    return status.canUseVideo
  }

  /**
   * Increment message usage
   */
  async incrementMessageUsage(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await this.supabase.rpc('increment_message_usage', {
        user_uuid: userId
      })

      if (error) {
        console.error('Error incrementing message usage:', error)
        return { success: false, error: error.message }
      }

      return { success: true }
    } catch (error) {
      console.error('Error incrementing message usage:', error)
      return { success: false, error: 'Failed to update usage' }
    }
  }

  /**
   * Increment video session usage (called when a video call is initiated)
   */
  async incrementVideoSession(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { data, error } = await this.supabase.rpc('increment_video_session', {
        user_uuid: userId
      })

      if (error) {
        console.error('Error incrementing video session:', error)
        return { success: false, error: error.message }
      }

      return { success: true }
    } catch (error) {
      console.error('Exception in incrementVideoSession:', error)
      return { success: false, error: error instanceof Error ? error.message : 'Failed to update usage' }
    }
  }

  /**
   * Create a new chat session
   */
  async createChatSession(sessionData: {
    userId: string
    scenarioType: string
    scenarioTitle: string
    scenarioDescription: string
    characterName: string
    characterRole: string
    mode: 'text' | 'video'
  }): Promise<{ sessionId: string | null; error?: string }> {
    try {
      // Convert camelCase to snake_case for database
      const dbSessionData = {
        user_id: sessionData.userId,
        scenario_type: sessionData.scenarioType,
        scenario_title: sessionData.scenarioTitle,
        scenario_description: sessionData.scenarioDescription,
        character_name: sessionData.characterName,
        character_role: sessionData.characterRole,
        mode: sessionData.mode
      }
      
      const { data, error } = await this.supabase
        .from('chat_sessions')
        .insert(dbSessionData)
        .select('id')
        .single()

      if (error) {
        console.error('Error creating chat session:', error)
        return { sessionId: null, error: error.message }
      }

      return { sessionId: data.id }
    } catch (error) {
      console.error('Error creating chat session:', error)
      return { sessionId: null, error: 'Failed to create session' }
    }
  }

  /**
   * Save a chat message
   */
  async saveChatMessage(messageData: {
    sessionId: string
    role: 'user' | 'assistant'
    content: string
    isFinal?: boolean
    messageType?: 'text' | 'speech'
  }): Promise<{ success: boolean; error?: string }> {
    try {
      // Convert camelCase to snake_case for database
      const dbMessageData = {
        session_id: messageData.sessionId,
        role: messageData.role,
        content: messageData.content,
        is_final: messageData.isFinal ?? true,
        message_type: messageData.messageType ?? 'text',
        timestamp: new Date().toISOString()
      }
      
      const { error } = await this.supabase
        .from('chat_messages')
        .insert(dbMessageData)

      if (error) {
        console.error('Error saving chat message:', error)
        return { success: false, error: error.message }
      }

      return { success: true }
    } catch (error) {
      console.error('Error saving chat message:', error)
      return { success: false, error: 'Failed to save message' }
    }
  }

  /**
   * Complete a chat session
   */
  async completeChatSession(sessionId: string, durationSeconds?: number): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await this.supabase
        .from('chat_sessions')
        .update({
          completed_at: new Date().toISOString(),
          duration_seconds: durationSeconds,
          updated_at: new Date().toISOString()
        })
        .eq('id', sessionId)

      if (error) {
        console.error('Error completing chat session:', error)
        return { success: false, error: error.message }
      }

      return { success: true }
    } catch (error) {
      console.error('Error completing chat session:', error)
      return { success: false, error: 'Failed to complete session' }
    }
  }

  /**
   * Get user's chat history
   */
  async getChatHistory(userId: string, limit: number = 10): Promise<any[]> {
    try {
      const { data, error } = await this.supabase
        .from('chat_sessions')
        .select(`
          *,
          chat_messages (
            id,
            role,
            content,
            timestamp,
            message_type
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit)

      if (error) {
        console.error('Error fetching chat history:', error)
        return []
      }

      return data || []
    } catch (error) {
      console.error('Error fetching chat history:', error)
      return []
    }
  }
}

export const usageService = new UsageService()
