"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Mic,
  MicOff,
  VideoIcon,
  VideoOff,
  PhoneOff,
  Volume2,
  VolumeX,
  Subtitles,
} from "lucide-react"
import { didAgentService, DIDAgentCallbacks } from "@/lib/did-service"
import { DID_CONFIG } from "@/lib/did-config"

// Type declarations for Web Speech API
declare global {
  interface Window {
    SpeechRecognition: any
    webkitSpeechRecognition: any
  }
}

interface SpeechRecognitionEvent {
  results: any[]
  resultIndex: number
}

interface SpeechRecognitionErrorEvent {
  error: string
}

interface VideoCallInterfaceProps {
  character: {
    name: string
    role: string
    avatar: string
    status?: "speaking" | "listening" | "thinking"
  }
  isCallActive: boolean
  onStartCall?: () => void
  onEndCall?: () => void
  onToggleMic?: () => void
  onToggleVideo?: () => void
  scenarioTitle?: string
}

interface TranscriptMessage {
  id: string
  text: string
  timestamp: Date
  isFinal: boolean
  isAgent?: boolean
}

// Helper function to get scenario-specific initial message (now handled by D-ID)
function getInitialHelpSeekerMessage(scenarioTitle?: string): string {
  if (!scenarioTitle) {
    return "Hello! I'm looking for coaching on a workplace situation I'm dealing with for my company/organization/firm. Can you help me navigate this challenge?"
  }

  const titleLower = scenarioTitle.toLowerCase()
  
  if (titleLower.includes('performance')) {
    return "Hi! I'm struggling with a performance review situation. I have an employee whose work has declined significantly over the past 6 months. How should I approach this conversation?"
  }
  
  if (titleLower.includes('conflict')) {
    return "Hello! I need help with a team conflict. Two of my team members have very different approaches to our project and it's affecting team dynamics. How can I mediate this effectively?"
  }
  
  if (titleLower.includes('promotion')) {
    return "Hi! I have an ambitious employee who's been asking about promotion opportunities. I want to handle this conversation properly. What's the best way to approach career development discussions?"
  }
  
  if (titleLower.includes('remote')) {
    return "Hello! I'm having challenges managing a remote employee whose productivity has declined. There are focus and distraction issues. How can I support them while maintaining expectations?"
  }
  
  if (titleLower.includes('difficult')) {
    return "Hi! I need to have a difficult conversation with one of my team members about a sensitive workplace issue. How should I prepare for and handle this conversation?"
  }
  
  return "Hello! I'm facing a challenging workplace management situation and could use your coaching. Can you help me think through this?"
}

// Enhanced Speech Recognition Manager
class SpeechManager {
  private recognition: any = null
  private isActive: boolean = false
  private isInitialized: boolean = false
  private silenceTimer: NodeJS.Timeout | null = null
  private forceStopRequested: boolean = false
  private callbacks: {
    onStart?: () => void
    onEnd?: () => void
    onResult?: (transcript: string, isFinal: boolean) => void
    onError?: (error: string) => void
    onSilenceDetected?: (finalText: string) => void
  } = {}

  constructor() {
    this.initialize()
  }

  private initialize() {
    if (typeof window === 'undefined') return

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      console.warn('🚫 Speech Recognition not supported')
      return
    }

    try {
      this.recognition = new SpeechRecognition()
      this.recognition.continuous = true
      this.recognition.interimResults = true
      this.recognition.lang = 'en-US'
      this.recognition.maxAlternatives = 1

      this.recognition.onstart = () => {
        this.isActive = true
        this.forceStopRequested = false
        console.log('🎤 STT: Started successfully')
        this.callbacks.onStart?.()
      }

      this.recognition.onend = () => {
        const wasActive = this.isActive
        this.isActive = false
        console.log('🛑 STT: Ended', { wasActive, forceStopRequested: this.forceStopRequested })
        this.callbacks.onEnd?.()
        
        // Clear any pending silence timer
        if (this.silenceTimer) {
          clearTimeout(this.silenceTimer)
          this.silenceTimer = null
        }
      }

      this.recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        console.log('❌ STT Error:', event.error)
        this.isActive = false
        
        // Only handle critical errors
        if (event.error === 'not-allowed') {
          this.callbacks.onError?.('Microphone access denied')
        } else if (event.error === 'network') {
          this.callbacks.onError?.('Network error')
        }
        // Ignore other errors like 'no-speech', 'aborted' as they're normal
      }

      this.recognition.onresult = (event: SpeechRecognitionEvent) => {
        let interimTranscript = ''
        let finalTranscript = ''

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript
          if (event.results[i].isFinal) {
            finalTranscript += transcript + ' '
          } else {
            interimTranscript += transcript
          }
        }

        // Handle interim results
        if (interimTranscript.trim()) {
          this.callbacks.onResult?.(interimTranscript.trim(), false)
          
          // Reset silence timer on new speech
          if (this.silenceTimer) {
            clearTimeout(this.silenceTimer)
          }
          
          // Set 3-second silence timer
          this.silenceTimer = setTimeout(() => {
            if (interimTranscript.trim()) {
              console.log('⏱️ STT: 3-second silence detected, submitting:', interimTranscript.trim())
              this.callbacks.onSilenceDetected?.(interimTranscript.trim())
              this.forceStop()
            }
          }, 3000)
        }

        // Handle final results
        if (finalTranscript.trim()) {
          console.log('✅ STT: Final transcript:', finalTranscript.trim())
          this.callbacks.onResult?.(finalTranscript.trim(), true)
          
          // Clear silence timer since we got final result
          if (this.silenceTimer) {
            clearTimeout(this.silenceTimer)
            this.silenceTimer = null
          }
        }
      }

      this.isInitialized = true
      console.log('✅ STT: Initialized successfully')
    } catch (error) {
      console.error('❌ STT: Initialization failed:', error)
    }
  }

  setCallbacks(callbacks: typeof this.callbacks) {
    this.callbacks = { ...this.callbacks, ...callbacks }
  }

  isSupported(): boolean {
    return this.isInitialized
  }

  isListening(): boolean {
    return this.isActive
  }

  async start(): Promise<boolean> {
    if (!this.recognition || this.isActive) {
      console.log('⚠️ STT: Cannot start - not initialized or already active')
      return false
    }

    try {
      console.log('🎤 STT: Starting...')
      this.forceStopRequested = false
      this.recognition.start()
      return true
    } catch (error) {
      console.error('❌ STT: Start failed:', error)
      return false
    }
  }

  forceStop(): void {
    if (!this.recognition) return

    console.log('🛑 STT: Force stopping...')
    this.forceStopRequested = true
    
    // Clear any timers
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer)
      this.silenceTimer = null
    }

    try {
      if (this.isActive) {
        this.recognition.stop()
      }
    } catch (error) {
      console.log('⚠️ STT: Force stop error (expected):', error)
    }
    
    // Force state reset
    this.isActive = false
  }

  cleanup(): void {
    console.log('🧹 STT: Cleaning up...')
    this.forceStop()
    this.callbacks = {}
  }
}

export function VideoCallInterfaceV2({
  character,
  isCallActive = true,
  onStartCall,
  onEndCall,
  onToggleMic,
  onToggleVideo,
  scenarioTitle,
}: VideoCallInterfaceProps) {
  // Basic call state
  const [isMuted, setIsMuted] = useState(false)
  const [isVideoOn, setIsVideoOn] = useState(true)
  const [isSpeakerOn, setIsSpeakerOn] = useState(true)
  const [callDuration, setCallDuration] = useState(0)
  const [isCallStarted, setIsCallStarted] = useState(false)
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null)
  
  // Speech recognition state
  const [isTranscriptPanelVisible, setIsTranscriptPanelVisible] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [currentTranscript, setCurrentTranscript] = useState("")
  const [finalTranscripts, setFinalTranscripts] = useState<TranscriptMessage[]>([])
  const [speechSupported, setSpeechSupported] = useState(false)
  
  // D-ID state
  const [isConnectingDID, setIsConnectingDID] = useState(false)
  const [isWaitingForFirstResponse, setIsWaitingForFirstResponse] = useState(false)
  const [hasReceivedFirstResponse, setHasReceivedFirstResponse] = useState(false)
  const [isAgentSpeaking, setIsAgentSpeaking] = useState(false)
  
  // Refs
  const videoRef = useRef<HTMLVideoElement>(null)
  const didVideoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const speechManagerRef = useRef<SpeechManager | null>(null)
  const lastTranscriptRef = useRef<string>('')

  // Initialize Speech Manager
  useEffect(() => {
    console.log('🚀 Initializing Speech Manager...')
    const speechManager = new SpeechManager()
    speechManagerRef.current = speechManager
    
    setSpeechSupported(speechManager.isSupported())
    
    speechManager.setCallbacks({
      onStart: () => {
        setIsListening(true)
        console.log('🎤 STT Callback: Started')
      },
      onEnd: () => {
        setIsListening(false)
        setCurrentTranscript("")
        console.log('🛑 STT Callback: Ended')
      },
      onResult: (transcript, isFinal) => {
        if (isFinal) {
          handleFinalTranscript(transcript)
        } else {
          setCurrentTranscript(transcript)
        }
      },
      onError: (error) => {
        console.error('❌ STT Callback: Error -', error)
        setIsListening(false)
      },
      onSilenceDetected: (finalText) => {
        handleFinalTranscript(finalText)
      }
    })

    return () => {
      speechManager.cleanup()
    }
  }, [])

  // Handle final transcript submission
  const handleFinalTranscript = useCallback(async (text: string) => {
    const trimmedText = text.trim()
    if (!trimmedText || trimmedText === lastTranscriptRef.current) {
      console.log('🚫 Duplicate or empty transcript prevented')
      return
    }

    lastTranscriptRef.current = trimmedText
    
    const newMessage: TranscriptMessage = {
      id: Date.now().toString(),
      text: trimmedText,
      timestamp: new Date(),
      isFinal: true,
      isAgent: false
    }

    console.log('✅ Final transcript submitted:', trimmedText)
    
    // Add to transcript history
    setFinalTranscripts(prev => [...prev, newMessage])
    setCurrentTranscript("")

    // Send to D-ID agent
    if (didAgentService.getConnectionStatus()) {
      try {
        console.log('📤 Sending to D-ID agent:', trimmedText)
        await didAgentService.chat(trimmedText)
        console.log('✅ Message sent to D-ID successfully')
      } catch (error) {
        console.error('❌ Failed to send to D-ID:', error)
      }
    }
  }, [])

  // Start speech recognition when agent stops speaking
  const startSpeechRecognition = useCallback(async (forceStart = false) => {
    if (!speechManagerRef.current) {
      console.log('⚠️ STT: No speech manager available')
      return
    }

    // Check conditions (can be bypassed with forceStart for debugging)
    if (!forceStart && (!hasReceivedFirstResponse || isAgentSpeaking || !isCallStarted || !didAgentService.getConnectionStatus())) {
      console.log('⚠️ STT: Cannot start - conditions not met', {
        hasManager: !!speechManagerRef.current,
        hasFirstResponse: hasReceivedFirstResponse,
        agentSpeaking: isAgentSpeaking,
        callStarted: isCallStarted,
        didConnected: didAgentService.getConnectionStatus(),
        forceStart
      })
      return
    }

    console.log('🎤 Starting speech recognition...', {
      hasFirstResponse: hasReceivedFirstResponse,
      agentSpeaking: isAgentSpeaking,
      callStarted: isCallStarted,
      forceStart
    })
    
    const started = await speechManagerRef.current.start()
    if (started) {
      console.log('✅ Speech recognition started successfully')
    } else {
      console.log('❌ Failed to start speech recognition')
    }
  }, [hasReceivedFirstResponse, isAgentSpeaking, isCallStarted])

  // Stop speech recognition when agent starts speaking
  const stopSpeechRecognition = useCallback(() => {
    if (!speechManagerRef.current) return
    
    console.log('🛑 Stopping speech recognition...')
    speechManagerRef.current.forceStop()
  }, [])

  // Start D-ID session
  const startDIDSession = useCallback(async () => {
    if (isConnectingDID || !didVideoRef.current) {
      console.log('⚠️ D-ID: Cannot start - already connecting or no video element')
      return
    }

    setIsConnectingDID(true)
    console.log('🚀 Starting D-ID session...')

    try {
      const callbacks: DIDAgentCallbacks = {
        onSrcObjectReady: (srcObject) => {
          console.log('📺 D-ID video source ready')
          if (didVideoRef.current) {
            didVideoRef.current.srcObject = srcObject
          }
        },
        
        onVideoStateChange: async (state) => {
          console.log('🎥 D-ID video state:', state)
          
          if (state === 'START') {
            console.log('🤖 Agent started speaking')
            setIsAgentSpeaking(true)
            stopSpeechRecognition()
            
            // Hide loader if still showing
            if (isWaitingForFirstResponse) {
              setIsWaitingForFirstResponse(false)
              setHasReceivedFirstResponse(true)
            }
          } else if (state === 'STOP') {
            console.log('🤖 Agent finished speaking')
            setIsAgentSpeaking(false)
            
            // If this is the first time agent stops (initial response), mark as received
            if (!hasReceivedFirstResponse) {
              console.log('🎬 First agent response completed - enabling speech recognition')
              setIsWaitingForFirstResponse(false)
              setHasReceivedFirstResponse(true)
            }
            
            // Wait a moment then start speech recognition
            setTimeout(() => {
              startSpeechRecognition()
            }, 500)
          }
        },
        
        onConnectionStateChange: async (state) => {
          console.log('🌐 D-ID connection state:', state)
          
          if (state === 'connected') {
            console.log('✅ D-ID connected - waiting for agent to be ready')
            setIsWaitingForFirstResponse(true)
            setHasReceivedFirstResponse(false)
            
            // Wait for agent to be fully ready before sending initial message
            const sendInitialMessage = async (retryCount = 0) => {
              try {
                // Check if agent is ready before attempting to send
                if (!didAgentService.isAgentReady()) {
                  throw new Error('Agent not ready to receive messages')
                }
                
                console.log(`📤 Attempting to send initial message (attempt ${retryCount + 1})`)
                
                // Use a simple, neutral message that lets D-ID handle the response
                // D-ID will use its configured welcome message and personality
                const initialMessage = "Hey, I'm glad you arranged this meeting today! We have a lot to catch up on. So what's new?"
                
                // Try speak first, fallback to chat if not available
                try {
                  if (typeof didAgentService.speak === 'function') {
                    await didAgentService.speak(initialMessage)
                  } else {
                    await didAgentService.chat(initialMessage)
                  }
                } catch (error) {
                  console.log('⚠️ Speak method failed, trying chat:', error)
                  await didAgentService.chat(initialMessage)
                }
                console.log('✅ Initial message sent successfully')
              } catch (error) {
                console.error(`❌ Failed to send initial message (attempt ${retryCount + 1}):`, error)
                
                // Retry up to 5 times with increasing delays
                if (retryCount < 5) {
                  const delay = (retryCount + 1) * 1500 // 1.5s, 3s, 4.5s, 6s, 7.5s delays
                  console.log(`⏰ Retrying in ${delay}ms...`)
                  setTimeout(() => sendInitialMessage(retryCount + 1), delay)
                } else {
                  console.error('❌ Failed to send initial message after 5 attempts')
                  setIsWaitingForFirstResponse(false)
                }
              }
            }
            
            // Wait 2 seconds for connection to stabilize, then send message
            setTimeout(() => sendInitialMessage(), 2000)
            
          } else if (state === 'disconnected') {
            console.log('🛑 D-ID disconnected')
            stopSpeechRecognition()
            setIsWaitingForFirstResponse(false)
            setHasReceivedFirstResponse(false)
          }
        },
        
        onNewMessage: (messages, type) => {
          console.log('💬 D-ID new message:', { type, messageCount: messages.length })
          
          // Handle first response - this happens when we get ANY response from agent
          if (type === 'answer' && !hasReceivedFirstResponse && messages.length > 0) {
            const latestMessage = messages[messages.length - 1]
            if (latestMessage?.role === 'assistant') {
              console.log('🎬 First agent response received - enabling speech recognition')
              setIsWaitingForFirstResponse(false)
              setHasReceivedFirstResponse(true)
            }
          }
          
          // Add agent message to transcripts
          if (type === 'answer' && messages.length > 0) {
            const latestMessage = messages[messages.length - 1]
            if (latestMessage?.content && latestMessage?.role === 'assistant') {
              const agentMessage: TranscriptMessage = {
                id: `agent-${Date.now()}`,
                text: latestMessage.content,
                timestamp: new Date(),
                isFinal: true,
                isAgent: true
              }
              
              setFinalTranscripts(prev => {
                // Prevent duplicates
                const exists = prev.find(msg => msg.isAgent && msg.text === agentMessage.text)
                if (exists) return prev
                
                return [...prev, agentMessage]
              })
            }
          }
        }
      }

      await didAgentService.initialize(DID_CONFIG.AGENT_ID, callbacks)
      await didAgentService.connect()
      
      console.log('✅ D-ID session started successfully')
    } catch (error) {
      console.error('❌ D-ID session failed:', error)
    } finally {
      setIsConnectingDID(false)
    }
  }, [isConnectingDID, scenarioTitle, startSpeechRecognition, stopSpeechRecognition, isWaitingForFirstResponse, hasReceivedFirstResponse])

  // Start video call
  const startVideoCall = useCallback(async () => {
    // Demo build: the avatar call is turned off. The button stays clickable but does nothing.
    return

    console.log('📹 Starting video call...')
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      })
      
      streamRef.current = stream
      setVideoStream(stream)
      setCallDuration(0)
      setIsTranscriptPanelVisible(true) // Show transcript panel by default
      
      // Notify parent component that video call has started (this will count the session)
      // Wait for it to complete before marking call as started
      if (onStartCall) {
        try {
          await onStartCall()
          // Only set isCallStarted to true after session is counted successfully
          setIsCallStarted(true)
          console.log('✅ Video call started successfully')
          
          // Start D-ID session after a delay
          setTimeout(() => {
            startDIDSession()
          }, 2000)
        } catch (error) {
          console.error('❌ Failed to start call (session increment failed):', error)
          // Stop the stream if session increment failed
          stream.getTracks().forEach(track => track.stop())
          streamRef.current = null
          setVideoStream(null)
          // Don't set isCallStarted, so the interface shows the start button again
        }
      } else {
        // No onStartCall handler, just start normally
        setIsCallStarted(true)
        console.log('✅ Video call started successfully')
        
        // Start D-ID session after a delay
        setTimeout(() => {
          startDIDSession()
        }, 2000)
      }
      
    } catch (error) {
      console.error('❌ Video call start failed:', error)
      // Fallback: still show interface even without camera
      setIsCallStarted(true)
      setCallDuration(0)
    }
  }, [startDIDSession, onStartCall])

  // Stop video call
  const stopVideoCall = useCallback(async () => {
    console.log('📹 Stopping video call - user clicked end call button')
    
    // Stop media streams
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    
    // Stop speech recognition
    stopSpeechRecognition()
    
    // Cleanup D-ID
    didAgentService.cleanup()
    
    // Reset state
    setVideoStream(null)
    setIsCallStarted(false)
    setCallDuration(0)
    setIsListening(false)
    setIsAgentSpeaking(false)
    setIsWaitingForFirstResponse(false)
    setHasReceivedFirstResponse(false)
    setCurrentTranscript("")
    lastTranscriptRef.current = ''
    
    // Call parent's handleVideoCallEnd to update usage in database
    console.log('📤 Calling onEndCall handler to update usage...')
    onEndCall?.()
  }, [onEndCall, stopSpeechRecognition])

  // Handle video stream assignment
  useEffect(() => {
    const videoElement = videoRef.current
    if (videoElement && videoStream) {
      if (videoElement.srcObject !== videoStream) {
        videoElement.srcObject = videoStream
      }
      
      // Control video tracks
      const videoTracks = videoStream.getVideoTracks()
      videoTracks.forEach(track => {
        track.enabled = isVideoOn
      })
    }
  }, [videoStream, isVideoOn])

  // Call duration timer - display only (usage tracking handled by parent)
  useEffect(() => {
    if (isCallActive && isCallStarted) {
      const timer = setInterval(() => {
        setCallDuration(prev => prev + 1)
      }, 1000)
      
      return () => {
        clearInterval(timer)
      }
    } else {
      // Reset duration when call is not active
      setCallDuration(0)
    }
  }, [isCallActive, isCallStarted]) // Removed onEndCall from deps to prevent timer reset

  // Stop call when isCallActive becomes false (from parent component)
  // This ensures the call actually stops when handleVideoCallEnd is called
  useEffect(() => {
    if (!isCallActive && isCallStarted) {
      console.log('🛑 isCallActive became false - stopping video call interface...')
      
      // Stop media streams
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
        streamRef.current = null
      }
      
      // Stop speech recognition
      if (speechManagerRef.current) {
        speechManagerRef.current.forceStop()
      }
      
      // Cleanup D-ID
      didAgentService.cleanup()
      
      // Reset state
      setVideoStream(null)
      setIsCallStarted(false)
      setCallDuration(0)
      setIsListening(false)
      setIsAgentSpeaking(false)
      setIsWaitingForFirstResponse(false)
      setHasReceivedFirstResponse(false)
      setCurrentTranscript("")
      lastTranscriptRef.current = ''
      
      console.log('✅ Video call interface stopped')
    }
  }, [isCallActive, isCallStarted])

  // Monitor state changes for debugging
  useEffect(() => {
    console.log('🔍 State Monitor:', {
      hasReceivedFirstResponse,
      isAgentSpeaking,
      isCallStarted,
      didConnected: didAgentService.getConnectionStatus(),
      isWaitingForFirstResponse,
      timestamp: new Date().toISOString()
    })
    
    // If agent is not speaking and we have received first response, try to start STT
    if (hasReceivedFirstResponse && !isAgentSpeaking && isCallStarted && didAgentService.getConnectionStatus()) {
      console.log('🔄 Conditions met - attempting to start STT')
      setTimeout(() => startSpeechRecognition(), 100)
    }
  }, [hasReceivedFirstResponse, isAgentSpeaking, isCallStarted, startSpeechRecognition])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
      }
      if (speechManagerRef.current) {
        speechManagerRef.current.cleanup()
      }
    }
  }, [])

  // Helper functions
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const handleMicToggle = useCallback(() => {
    if (streamRef.current) {
      const audioTracks = streamRef.current.getAudioTracks()
      audioTracks.forEach(track => {
        track.enabled = isMuted
      })
    }
    setIsMuted(!isMuted)
    onToggleMic?.()
  }, [isMuted, onToggleMic])

  const handleVideoToggle = useCallback(() => {
    setIsVideoOn(!isVideoOn)
    onToggleVideo?.()
  }, [isVideoOn, onToggleVideo])

  const getStatusColor = (status?: string) => {
    switch (status) {
      case "speaking": return "border-green-400 shadow-green-400/50"
      case "thinking": return "border-yellow-400 shadow-yellow-400/50"
      case "listening": return "border-blue-400 shadow-blue-400/50"
      default: return "border-gray-400 shadow-gray-400/50"
    }
  }

  const getStatusText = (status?: string) => {
    switch (status) {
      case "speaking": return "Speaking..."
      case "thinking": return "Thinking..."
      case "listening": return "Listening..."
      default: return "Connected"
    }
  }

  return (
    <div className="relative w-full h-full bg-gray-900 rounded-2xl overflow-hidden shadow-2xl">
      {/* Top Bar */}
      <div className="absolute top-0 left-0 right-0 z-20 bg-black/20 backdrop-blur-sm p-4">
        <div className="flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium">{formatDuration(callDuration)}</span>
            </div>
            
            <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
              {getStatusText(character.status)}
            </Badge>
            
            {isCallStarted && (
              <>
                <Badge 
                  variant="secondary" 
                  className={`${isListening ? 'bg-red-500/20 border-red-400' : 'bg-green-500/20 border-green-400'} text-white`}
                >
                  {isListening ? '🎤 Listening' : '🎤 Ready'}
                </Badge>
                
                {didAgentService.getConnectionStatus() && (
                  <Badge variant="secondary" className="bg-blue-500/20 border-blue-400 text-white">
                    🤖 AI Agent
                  </Badge>
                )}
                
                {isConnectingDID && (
                  <Badge variant="secondary" className="bg-yellow-500/20 border-yellow-400 text-white">
                    🔄 Connecting...
                  </Badge>
                )}
                
                {isWaitingForFirstResponse && (
                  <Badge variant="secondary" className="bg-blue-500/20 border-blue-400 text-white">
                    🎬 Preparing...
                  </Badge>
                )}
              </>
            )}
          </div>
          
          {/* Controls */}
          {isCallStarted && (
            <div className="flex items-center gap-2">
              {/* Microphone */}
              <Button
                variant={isMuted ? "destructive" : "ghost"}
                size="sm"
                className="h-10 w-10 rounded-full text-white hover:bg-white/20"
                onClick={handleMicToggle}
              >
                {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </Button>

              {/* Video */}
              <Button
                variant={!isVideoOn ? "destructive" : "ghost"}
                size="sm"
                className="h-10 w-10 rounded-full text-white hover:bg-white/20"
                onClick={handleVideoToggle}
              >
                {isVideoOn ? <VideoIcon className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
              </Button>

              {/* Speaker */}
              <Button
                variant="ghost"
                size="sm"
                className="h-10 w-10 rounded-full text-white hover:bg-white/20"
                onClick={() => setIsSpeakerOn(!isSpeakerOn)}
              >
                {isSpeakerOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </Button>

              {/* Transcript Panel Toggle */}
              <Button
                variant="ghost"
                size="sm"
                className={`h-10 w-10 rounded-full text-white hover:bg-white/20 ${isTranscriptPanelVisible ? 'bg-blue-500/30' : ''}`}
                onClick={() => setIsTranscriptPanelVisible(!isTranscriptPanelVisible)}
                disabled={!speechSupported}
                title={speechSupported ? "Show/Hide Live Transcription" : "Speech recognition not supported"}
              >
                <Subtitles className="h-4 w-4" />
              </Button>

              {/* Debug: Force Start STT (remove in production) */}
              {process.env.NODE_ENV === 'development' && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-10 px-3 rounded-full text-white border-white/30 hover:bg-white/20"
                  onClick={() => startSpeechRecognition(true)}
                  title="Force Start Speech Recognition (Debug)"
                >
                  🎤
                </Button>
              )}

              {/* End Call */}
              <Button
                variant="destructive"
                size="sm"
                className="h-10 w-10 rounded-full bg-red-500 hover:bg-red-600 ml-2"
                onClick={stopVideoCall}
              >
                <PhoneOff className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Main Video Area */}
      {!isCallStarted ? (
        <div className="relative w-full h-full flex items-center justify-center bg-gray-800">
          <div className="text-center text-white">
            <VideoIcon className="h-16 w-16 mx-auto mb-4 text-gray-400" />
            <h3 className="text-xl font-semibold mb-2">Ready to start your training session?</h3>
            <p className="text-gray-300 mb-6">Click below to begin the video call with {character.name}</p>
            <Button onClick={startVideoCall} size="lg" className="bg-blue-600 hover:bg-blue-700">
              <VideoIcon className="h-5 w-5 mr-2" />
              Start Video Call
            </Button>
          </div>
        </div>
      ) : (
        <div className="relative w-full h-full">
          {/* AI Character Video */}
          <div className="relative w-full h-full">
            <div className={`absolute inset-4 rounded-2xl border-4 transition-all duration-300 ${getStatusColor(character.status)} shadow-2xl overflow-hidden`}>
              {/* D-ID Video */}
              <video
                ref={didVideoRef}
                autoPlay
                playsInline
                muted={false}
                className={`w-full h-full object-contain ${didAgentService.getConnectionStatus() ? 'block' : 'hidden'}`}
                style={{ transform: 'scaleX(-1)' }}
              />
              
              {/* Character Image (fallback) */}
              {(!didAgentService.getConnectionStatus() || isWaitingForFirstResponse) && (
                <div className="w-full h-full flex items-center justify-center bg-gray-800">
                  <img
                    src={character.avatar || "/images/neutral-account.svg"}
                    alt={character.name}
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
              
              {/* Loading Overlay */}
              {(isConnectingDID || isWaitingForFirstResponse) && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <div className="text-white text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-2"></div>
                    <p className="text-sm">
                      {isConnectingDID ? 'Connecting to AI Agent...' : `Initializing ${scenarioTitle || 'Training Session'}...`}
                    </p>
                    {isWaitingForFirstResponse && (
                      <p className="text-xs text-gray-300 mt-1">Preparing scenario for you...</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* User Video (Picture-in-Picture) */}
          <div className="absolute top-20 right-6 w-36 h-28 bg-gray-800 rounded-xl border-2 border-white/30 shadow-xl overflow-hidden">
            {isVideoOn && videoStream ? (
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                className="w-full h-full object-cover"
                style={{ transform: 'scaleX(-1)' }}
              />
            ) : (
              <div className="w-full h-full bg-gray-700 flex items-center justify-center">
                <VideoOff className="h-8 w-8 text-gray-400" />
              </div>
            )}
            
            {isMuted && (
              <div className="absolute top-1 right-1 bg-red-500 rounded-full p-1.5">
                <MicOff className="h-3 w-3 text-white" />
              </div>
            )}
            
            {/* Video off indicator */}
            {!isVideoOn && (
              <div className="absolute top-1 left-1 bg-gray-600 rounded-full p-1.5">
                <VideoOff className="h-3 w-3 text-white" />
              </div>
            )}
          </div>

          {/* Transcript Panel */}
          {isTranscriptPanelVisible && isCallStarted && (
            <div className="absolute bottom-6 left-6 right-6 z-10">
              <div className="bg-black/70 backdrop-blur-sm rounded-lg border border-white/20 max-h-32 overflow-y-auto">
                <div className="p-4 space-y-2">
                  {/* Current interim transcript */}
                  {currentTranscript && (
                    <div className="flex items-start gap-2">
                      <div className="w-2 h-2 bg-blue-400 rounded-full mt-2 animate-pulse"></div>
                      <div className="flex-1">
                        <div className="text-xs text-blue-300 mb-1">You (speaking...)</div>
                        <div className="text-sm text-gray-300 italic">{currentTranscript}</div>
                      </div>
                    </div>
                  )}
                  
                  {/* Latest final message */}
                  {finalTranscripts.length > 0 && (
                    <div className="flex items-start gap-2">
                      <div className={`w-2 h-2 rounded-full mt-2 ${finalTranscripts[finalTranscripts.length - 1].isAgent ? 'bg-green-400' : 'bg-blue-400'}`}></div>
                      <div className="flex-1">
                        <div className={`text-xs mb-1 ${finalTranscripts[finalTranscripts.length - 1].isAgent ? 'text-green-300' : 'text-blue-300'}`}>
                          {finalTranscripts[finalTranscripts.length - 1].isAgent ? `${character.name} (AI Agent)` : 'You'}
                        </div>
                        <div className="text-sm text-white">
                          {finalTranscripts[finalTranscripts.length - 1].text}
                        </div>
                        <div className="text-xs text-gray-400 mt-1">
                          {finalTranscripts[finalTranscripts.length - 1].timestamp.toLocaleTimeString()}
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {/* Status indicators */}
                  <div className="flex items-center gap-4 pt-2 border-t border-white/10">
                    <div className={`flex items-center gap-1 text-xs ${isListening ? 'text-blue-300' : 'text-gray-400'}`}>
                      <div className={`w-1 h-1 rounded-full ${isListening ? 'bg-blue-400 animate-pulse' : 'bg-gray-400'}`}></div>
                      {isListening ? 'Listening...' : 'Standby'}
                    </div>
                    <div className={`flex items-center gap-1 text-xs ${isAgentSpeaking ? 'text-green-300' : 'text-gray-400'}`}>
                      <div className={`w-1 h-1 rounded-full ${isAgentSpeaking ? 'bg-green-400 animate-pulse' : 'bg-gray-400'}`}></div>
                      {isAgentSpeaking ? 'Agent speaking...' : 'Agent ready'}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-gray-400">
                      <div className="w-1 h-1 rounded-full bg-gray-400"></div>
                      {finalTranscripts.length} messages
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Character Info Overlay */}
      <div className="absolute top-20 left-6 bg-black/60 backdrop-blur-sm rounded-lg px-3 py-2">
        <div className="flex items-center gap-2 text-white">
                      <Avatar className="h-6 w-6">
              <AvatarImage src={character.avatar || "/images/neutral-account.svg"} />
              <AvatarFallback>{character.name[0]}</AvatarFallback>
            </Avatar>
          <div>
            <p className="text-sm font-semibold">
              {character.name}
              {didAgentService.getConnectionStatus() && <span className="ml-1 text-blue-400">🤖</span>}
            </p>
            <p className="text-xs text-gray-300">
              {didAgentService.getConnectionStatus() ? "AI Agent (Live)" : character.role}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
