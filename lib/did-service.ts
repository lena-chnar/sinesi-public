import * as sdk from '@d-id/client-sdk'
import { DID_CONFIG } from './did-config'

export interface DIDAgentCallbacks {
  onSrcObjectReady?: (value: any) => void
  onVideoStateChange?: (state: string) => void
  onConnectionStateChange?: (state: string) => void
  onNewMessage?: (messages: any[], type: string) => void
}

class DIDAgentService {
  private agentManager: any = null
  private isConnected = false
  private currentAgentId: string | null = null
  private callbacks: DIDAgentCallbacks = {}

  constructor() {
    // Initialize with default configuration
  }

  // Initialize the agent manager
  async initialize(agentId: string, callbacks: DIDAgentCallbacks = {}) {
    try {
      console.log('🚀 Initializing D-ID Agent SDK...', { agentId })
      
      this.currentAgentId = agentId
      this.callbacks = callbacks

      // Define the SDK callbacks
      const sdkCallbacks = {
        onSrcObjectReady: (value: any) => {
          console.log('📺 Video source object ready:', value)
          this.callbacks.onSrcObjectReady?.(value)
        },
        onVideoStateChange: (state: string) => {
          console.log('🎥 Video state changed:', state)
          this.callbacks.onVideoStateChange?.(state)
        },
        onConnectionStateChange: (state: string) => {
          console.log('🌐 Connection state changed:', state)
          this.callbacks.onConnectionStateChange?.(state)
          
          if (state === 'connected') {
            this.isConnected = true
          } else if (state === 'disconnected') {
            this.isConnected = false
          }
        },
        onNewMessage: (messages: any[], type: string) => {
          console.log('💬 New message received:', { messages, type })
          this.callbacks.onNewMessage?.(messages, type)
        }
      }

      // Define stream options
      const streamOptions = {
        compatibilityMode: 'auto' as const,
        streamWarmup: true
      }

      const userAuth = {
        type: 'key' as const,
        clientKey: DID_CONFIG.CLIENT_KEY
      }

      // Create agent manager
      this.agentManager = await sdk.createAgentManager(agentId, {
        auth: userAuth,
        callbacks: sdkCallbacks,
        streamOptions: streamOptions,
        mode: 'Functional' as any
      })

      console.log('✅ D-ID Agent SDK initialized successfully')
      return this.agentManager
      
    } catch (error) {
      console.error('❌ Failed to initialize D-ID Agent SDK:', error)
      throw error
    }
  }

  // Connect to the agent
  async connect(): Promise<void> {
    if (!this.agentManager) {
      throw new Error('Agent manager not initialized. Call initialize() first.')
    }

    try {
      console.log('🔗 Connecting to D-ID agent...')
      await this.agentManager.connect()
      console.log('✅ Connected to D-ID agent')
    } catch (error) {
      console.error('❌ Failed to connect to D-ID agent:', error)
      throw error
    }
  }

  // Send a message to the agent (triggers video response)
  async chat(message: string): Promise<void> {
    if (!this.agentManager) {
      throw new Error('Agent manager not initialized')
    }

    if (!this.isConnected) {
      throw new Error('Not connected to agent')
    }

    try {
      console.log('💬 Sending message to agent:', message)
      
      // Additional check to ensure agent manager is ready
      if (typeof this.agentManager.chat !== 'function') {
        throw new Error('Agent manager chat method not available')
      }
      
      await this.agentManager.chat(message)
      console.log('✅ Message sent successfully')
    } catch (error) {
      console.error('❌ Failed to send message:', error)
      
      // Provide more specific error information
      if (error instanceof Error) {
        throw new Error(`D-ID chat failed: ${error.message}`)
      } else {
        throw new Error(`D-ID chat failed: ${String(error)}`)
      }
    }
  }

  // Make agent speak text (video response)
  async speak(text: string): Promise<void> {
    if (!this.agentManager) {
      throw new Error('Agent manager not initialized')
    }

    if (!this.isConnected) {
      throw new Error('Not connected to agent')
    }

    try {
      console.log('🗣️ Making agent speak:', text)
      await this.agentManager.speak({
        type: 'text',
        input: text
      })
      console.log('✅ Speak command sent successfully')
    } catch (error) {
      console.error('❌ Failed to make agent speak:', error)
      throw error
    }
  }

  // Reconnect to agent
  async reconnect(): Promise<void> {
    if (!this.agentManager) {
      throw new Error('Agent manager not initialized')
    }

    try {
      console.log('🔄 Reconnecting to D-ID agent...')
      await this.agentManager.reconnect()
      console.log('✅ Reconnected to D-ID agent')
    } catch (error) {
      console.error('❌ Failed to reconnect to D-ID agent:', error)
      throw error
    }
  }

  // Disconnect from agent
  async disconnect(): Promise<void> {
    if (!this.agentManager) {
      return
    }

    try {
      console.log('🔌 Disconnecting from D-ID agent...')
      await this.agentManager.disconnect()
      this.isConnected = false
      console.log('✅ Disconnected from D-ID agent')
    } catch (error) {
      console.error('❌ Failed to disconnect from D-ID agent:', error)
      throw error
    }
  }

  // Check if connected
  getConnectionStatus(): boolean {
    return this.isConnected
  }

  // Check if agent is ready to receive messages
  isAgentReady(): boolean {
    return this.isConnected && 
           this.agentManager && 
           typeof this.agentManager.chat === 'function'
  }

  // Get current agent ID
  getCurrentAgentId(): string | null {
    return this.currentAgentId
  }

  // Clean up resources
  cleanup(): void {
    console.log('🧹 Cleaning up D-ID Agent Service...')
    
    if (this.agentManager) {
      this.disconnect().catch(console.error)
      this.agentManager = null
    }
    
    this.isConnected = false
    this.currentAgentId = null
    this.callbacks = {}
  }
}

// Export singleton instance
export const didAgentService = new DIDAgentService() 