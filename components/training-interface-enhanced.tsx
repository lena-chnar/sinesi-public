"use client"

import React, { useState, useEffect, useRef, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { VideoCallInterfaceV2 } from "./video-call-interface-v2"
import { MessageSquare, Video, Send, RotateCcw, MessageCircle, BarChart3, AlertTriangle, Mic, MicOff, RefreshCw, ThumbsUp, Activity, Clock, Brain, ChevronDown, ChevronUp } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { openAIService } from "@/lib/openai-service"
import { useAuth } from "@/components/auth-provider"
import { usageService } from "@/lib/usage-service"
import { useUsage } from "@/components/usage-context"
import { toast } from "@/hooks/use-toast"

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

// Component to format structured messages with bullet points and markdown
function FormattedMessage({ content }: { content: string }) {
  // Function to render text with markdown formatting
  const renderFormattedText = (text: string): (string | React.ReactElement)[] | string => {
    // Handle bold text (**text**)
    const boldMatches = Array.from(text.matchAll(/\*\*(.*?)\*\*/g))
    
    if (boldMatches.length === 0) {
      return text
    }
    
    const elements: (string | React.ReactElement)[] = []
    let lastIndex = 0
    
    boldMatches.forEach((match, index) => {
      const matchIndex = match.index ?? 0
      
      // Add text before the bold part
      if (matchIndex > lastIndex) {
        const beforeText = text.substring(lastIndex, matchIndex)
        if (beforeText) elements.push(beforeText)
      }
      
      // Add bold text
      elements.push(
        <strong key={`bold-${index}`} className="font-semibold">
          {match[1]}
        </strong>
      )
      
      lastIndex = matchIndex + match[0].length
    })
    
    // Add remaining text
    if (lastIndex < text.length) {
      const remainingText = text.substring(lastIndex)
      if (remainingText) elements.push(remainingText)
    }
    
    return elements
  }
  
  // Split content by lines and process each line
  const lines = content.split('\n').filter(line => line.trim() !== '')
  
  return (
    <div className="space-y-2">
      {lines.map((line, index) => {
        const trimmedLine = line.trim()
        
        // Check if line starts with bullet point (• or -)
        if (trimmedLine.startsWith('•') || trimmedLine.startsWith('-')) {
          const bulletText = trimmedLine.substring(1).trim()
          return (
            <div key={index} className="flex items-start gap-2">
              <span className="text-sm mt-0.5 flex-shrink-0">•</span>
              <span className="text-sm">{renderFormattedText(bulletText)}</span>
            </div>
          )
        }
        
        // Check if line starts with number (1. 2. etc.)
        if (/^\d+\./.test(trimmedLine)) {
          const match = trimmedLine.match(/^(\d+\.)(.*)/)
          if (match) {
            return (
              <div key={index} className="flex items-start gap-2">
                <span className="text-sm mt-0.5 flex-shrink-0 font-medium">{match[1]}</span>
                <span className="text-sm">{renderFormattedText(match[2].trim())}</span>
              </div>
            )
          }
        }
        
        // Regular paragraph with formatting
        return (
          <p key={index} className="text-sm">
            {renderFormattedText(trimmedLine)}
          </p>
        )
      })}
    </div>
  )
}

interface TrainingInterfaceProps {
  scenario: {
    title: string
    description: string
    character: {
      name: string
      role: string
      avatar: string
      initialMessage: string
    }
  }
}

export function TrainingInterface({ scenario }: TrainingInterfaceProps) {
  const { user } = useAuth()
  const { usageStatus, refreshUsage } = useUsage()
  const [mode, setMode] = useState<"text" | "video">("text")
  const [messages, setMessages] = useState([] as {
    id: number
    sender: "user" | "ai"
    content: string
    timestamp: Date
  }[])
  const [inputMessage, setInputMessage] = useState("")
  const [isCallActive, setIsCallActive] = useState(false)
  const [characterStatus, setCharacterStatus] = useState<"speaking" | "listening" | "thinking">("listening")
  const [isListening, setIsListening] = useState(false)
  const [isVideoCallStarted, setIsVideoCallStarted] = useState(false)
  const [isClient, setIsClient] = useState(false)
  const [isSpeechSupported, setIsSpeechSupported] = useState(false)
  const [interimText, setInterimText] = useState("")
  const [isLoadingResponse, setIsLoadingResponse] = useState(false)
  const [streamingMessage, setStreamingMessage] = useState("")
  const [isStreaming, setIsStreaming] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [sessionStartTime, setSessionStartTime] = useState<Date | null>(null)
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false) // Closed by default
  
  // Refs for scrolling and speech recognition
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<any>(null)
  const pauseTimerRef = useRef<NodeJS.Timeout | null>(null)
  const initialTextRef = useRef("")
  
  // Ref to prevent duplicate calls to handleVideoCallEnd
  const isEndingCallRef = useRef(false)

  // Get derived values from usage status
  const canSendMessage = usageStatus?.canSendMessage ?? true
  const canUseVideo = usageStatus?.canUseVideo ?? true
  const videoSessionsRemaining = usageStatus?.videoSessionsRemaining ?? 2

  useEffect(() => {
    setIsClient(true)
    
    // Initialize Speech Recognition for text input
    if (typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
      if (SpeechRecognition) {
        setIsSpeechSupported(true)
        recognitionRef.current = new SpeechRecognition()
        
        const recognition = recognitionRef.current
        recognition.continuous = true
        recognition.interimResults = true
        recognition.lang = 'en-US'
        
        recognition.onstart = () => {
          setIsListening(true)
          console.log('🎤 TEXT INPUT: Speech recognition started')
        }
        
        recognition.onend = () => {
          setIsListening(false)
          setInterimText("")
          console.log('🛑 TEXT INPUT: Speech recognition ended')
          // Auto-restart if still in listening mode (for continuous listening)
          if (isListening) {
            setTimeout(() => {
              if (recognitionRef.current && isListening) {
                try {
                  recognitionRef.current.start()
                } catch (error) {
                  console.log("Recognition restart failed:", error)
                }
              }
            }, 100)
          }
        }
        
        recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
          // Handle different types of speech recognition errors
          switch (event.error) {
            case 'no-speech':
              console.log('🔇 TEXT INPUT: No speech detected (normal)')
              break
            case 'not-allowed':
              console.error('❌ TEXT INPUT: Microphone access denied')
              alert('Microphone access is required for voice input. Please allow microphone access and try again.')
              setIsListening(false)
              break
            case 'network':
              console.error('❌ TEXT INPUT: Network issue')
              break
            case 'aborted':
              console.log('🛑 TEXT INPUT: Aborted (normal during restart)')
              break
            case 'audio-capture':
              console.error('❌ TEXT INPUT: Audio capture failed')
              setIsListening(false)
              break
            case 'service-not-allowed':
              console.error('❌ TEXT INPUT: Service not allowed')
              setIsListening(false)
              break
            default:
              console.error('❌ TEXT INPUT: Speech recognition error:', event.error)
          }
        }
        
        recognition.onresult = (event: SpeechRecognitionEvent) => {
          let interim = ''
          let final = ''
          
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript
            if (event.results[i].isFinal) {
              final += transcript + ' '
            } else {
              interim += transcript
            }
          }
          
          // Console log interim transcripts
          if (interim.trim()) {
            console.log('🎤 TEXT INPUT INTERIM:', {
              text: interim.trim(),
              timestamp: new Date().toISOString(),
              isFinal: false
            })
          }
          
          setInterimText(interim)
          
          // Combine initial text + any final text + current interim
          const combinedText = (initialTextRef.current + final + interim).trim()
          setInputMessage(combinedText)
          
          if (final.trim()) {
            // Update the initial text ref to include the final text
            initialTextRef.current = (initialTextRef.current + final).trim() + ' '
            console.log('✅ TEXT INPUT FINAL:', {
              finalText: final.trim(),
              combinedText: initialTextRef.current,
              timestamp: new Date().toISOString()
            })
          }
          
          // Reset pause timer whenever we get new speech
          if (pauseTimerRef.current) {
            clearTimeout(pauseTimerRef.current)
            console.log('⏰ TEXT INPUT: Pause timer reset - New speech detected')
          }
          
          // Set new pause timer for 3 seconds
          if (interim.trim() || final.trim()) {
            pauseTimerRef.current = setTimeout(() => {
              console.log('⏱️ TEXT INPUT: 3 second pause detected - Auto-stopping')
              if (recognitionRef.current && isListening) {
                recognitionRef.current.stop()
              }
            }, 3000)
            
            console.log('⏰ TEXT INPUT: Pause timer started - Will auto-stop in 3 seconds if no new speech')
          }
        }
      }
    }
    
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
      if (pauseTimerRef.current) {
        clearTimeout(pauseTimerRef.current)
      }
    }
  }, [])

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Initialize ChatGPT conversation when component mounts
  useEffect(() => {
    if (isClient && user) {
      // Don't create chat session yet - wait for first user message
      
      // Determine scenario key based on the title
      const scenarioKey = getScenarioKey(scenario.title)
      if (scenarioKey) {
        // Initialize conversation - API route handles all context now
        openAIService.initializeConversation(scenarioKey)
      }
      
      // Add initial AI message if no messages exist
      if (messages.length === 0) {
        addInitialAIMessage()
      }
    }
  }, [isClient, scenario, user])

  // Create chat session in database
  const createChatSession = async () => {
    if (!user) return

    try {
      const scenarioKey = getScenarioKey(scenario.title)
      const { sessionId, error } = await usageService.createChatSession({
        userId: user.id,
        scenarioType: scenarioKey || 'unknown',
        scenarioTitle: scenario.title,
        scenarioDescription: scenario.description,
        characterName: scenario.character.name,
        characterRole: scenario.character.role,
        mode: mode
      })

      if (error) {
        console.error('Error creating chat session:', error)
        toast({
          title: "Error",
          description: "Failed to create chat session",
          variant: "destructive"
        })
      } else {
        setSessionId(sessionId)
        setSessionStartTime(new Date())
        console.log('✅ Chat session created:', sessionId)
      }
    } catch (error) {
      console.error('Error creating chat session:', error)
    }
  }

  // Helper function to determine scenario key from title
  const getScenarioKey = (title: string): string | null => {
    const titleLower = title.toLowerCase()
    if (titleLower.includes('performance')) return 'performance-review'
    if (titleLower.includes('conflict')) return 'conflict-resolution'
    if (titleLower.includes('promotion')) return 'promotion'
    if (titleLower.includes('remote')) return 'remote-team'
    if (titleLower.includes('difficult')) return 'difficult-conversations'
    return null
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  // Add initial AI message based on scenario context
  const addInitialAIMessage = () => {
    const scenarioTitle = scenario.title.toLowerCase()
    let initialMessage = "Hi! I'm glad we could meet today."

    // Scenario-specific initial messages that show the employee's state of mind
    if (scenarioTitle.includes('performance')) {
      initialMessage = "Hi... I guess we need to talk about my work. I know things haven't been great lately."
    } else if (scenarioTitle.includes('promotion')) {
      initialMessage = "Hey! I'm really excited about this meeting. I've been waiting to discuss my career growth."
    } else if (scenarioTitle.includes('conflict')) {
      initialMessage = "Hi. So... I heard you wanted to talk about the team situation. It's been pretty tense lately."
    } else if (scenarioTitle.includes('remote')) {
      initialMessage = "Hey! Thanks for making time. I know my work from home situation has been... challenging."
    } else if (scenarioTitle.includes('difficult')) {
      initialMessage = "Hi. I'm a bit nervous about this meeting, but I'm glad we're talking."
    }

    const aiMessage = {
      id: 1,
      sender: "ai" as const,
      content: initialMessage,
      timestamp: new Date(),
    }

    setMessages([aiMessage])
    
    // Save initial AI message to database
    if (sessionId) {
      saveMessageToDatabase(aiMessage)
    }
  }

  // Save message to database
  const saveMessageToDatabase = async (message: any) => {
    if (!sessionId) return

    try {
      await usageService.saveChatMessage({
        sessionId,
        role: message.sender === 'user' ? 'user' : 'assistant',
        content: message.content,
        isFinal: true,
        messageType: 'text'
      })
    } catch (error) {
      console.error('Error saving message to database:', error)
    }
  }

  const sendMessage = async () => {
    // Demo build: chat is turned off. The button stays clickable but does nothing.
    return

    if (!inputMessage.trim() || isLoadingResponse || isStreaming || !canSendMessage) {
      if (!canSendMessage) {
        toast({
          title: "Daily Limit Reached",
          description: "You've reached your daily message limit. Upgrade to Pro for more messages.",
          variant: "destructive"
        })
      }
      return
    }

    const userMessage = inputMessage.trim()
    const scenarioKey = getScenarioKey(scenario.title)
    
    if (!scenarioKey) {
      console.error('Unknown scenario key for:', scenario.title)
      return
    }

    const newMessage = {
      id: messages.length + 1,
      sender: "user" as const,
      content: userMessage,
      timestamp: new Date(),
    }

    setMessages(prev => [...prev, newMessage])
    setInputMessage("")
    setIsLoadingResponse(true)
    setIsStreaming(true)
    setCharacterStatus("thinking")
    setStreamingMessage("")

    // Create session if it doesn't exist (first message)
    if (!sessionId) {
      await createChatSession()
    }
    
    // Save user message to database
    if (sessionId) {
      await saveMessageToDatabase(newMessage)
    }

    // Add a placeholder AI message that will be updated during streaming
    const aiMessageId = messages.length + 2
    const aiMessage = {
      id: aiMessageId,
      sender: "ai" as const,
      content: "",
      timestamp: new Date(),
    }
    
    setMessages(prev => [...prev, aiMessage])
    setCharacterStatus("speaking")

    try {
      // Increment message usage and refresh usage status
      // This is one of only two places where usage is refreshed:
      // 1. On page reload (handled by usage-context)
      // 2. Here - when sending a chat message
      if (user) {
        usageService.incrementMessageUsage(user.id).catch(err => {
          console.warn('Failed to increment usage (non-blocking):', err)
        })
        // Refresh usage after sending chat message (non-blocking)
        refreshUsage().catch(err => {
          console.warn('Failed to refresh usage (non-blocking):', err)
        })
      }

      // Send message to ChatGPT with streaming
      const fullResponse = await openAIService.sendMessage(scenarioKey, userMessage, (chunk: string) => {
        // Update the streaming message content
        setStreamingMessage(prev => {
          const newContent = prev + chunk
          
          // Update the AI message in the messages array
          setMessages(prevMessages => 
            prevMessages.map(msg => 
              msg.id === aiMessageId 
                ? { ...msg, content: newContent }
                : msg
            )
          )
          
          return newContent
        })
      })

      // Finalize the AI message with the complete response
      setMessages(prevMessages => 
        prevMessages.map(msg => 
          msg.id === aiMessageId 
            ? { ...msg, content: fullResponse }
            : msg
        )
      )

      // Save AI message to database
      if (sessionId) {
        await saveMessageToDatabase({
          id: aiMessageId,
          sender: "ai",
          content: fullResponse,
          timestamp: new Date()
        })
      }

    } catch (error) {
      console.error('Error sending message:', error)
      
      // Show more specific error message
      const errorMessage = error instanceof Error ? error.message : 'Failed to send message'
      toast({
        title: "Error",
        description: errorMessage.includes('OpenAI') || errorMessage.includes('API') 
          ? errorMessage 
          : "Failed to send message. Please try again.",
        variant: "destructive"
      })
      
      // Update the AI message with error content instead of removing it
      setMessages(prev => 
        prev.map(msg => 
          msg.id === aiMessageId 
            ? { ...msg, content: "I apologize, but I'm having trouble responding right now. Please try again." }
            : msg
        )
      )
    } finally {
      setIsLoadingResponse(false)
      setIsStreaming(false)
      setStreamingMessage("")
      setCharacterStatus("listening")
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const toggleSpeechRecognition = () => {
    if (!isSpeechSupported) {
      alert('Speech recognition is not supported in this browser.')
      return
    }

    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
      if (pauseTimerRef.current) {
        clearTimeout(pauseTimerRef.current)
      }
    } else {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start()
        } catch (error) {
          console.error('Failed to start speech recognition:', error)
        }
      }
    }
  }

  const resetConversation = () => {
    setMessages([])
    setInputMessage("")
    setStreamingMessage("")
    setIsStreaming(false)
    setIsLoadingResponse(false)
    setCharacterStatus("listening")
    
    // Complete current session and create new one
    if (sessionId && sessionStartTime) {
      const duration = Math.floor((new Date().getTime() - sessionStartTime.getTime()) / 1000)
      usageService.completeChatSession(sessionId, duration)
    }
    
    // Create new session
    createChatSession()
    
    // Add initial AI message
    addInitialAIMessage()
  }

  const handleModeChange = async (newMode: "text" | "video") => {
    if (newMode === "video" && !canUseVideo) {
      toast({
        title: "Daily Limit Reached",
        description: "You've reached your daily video session limit (2 sessions/day). Upgrade to Pro for more sessions.",
        variant: "destructive"
      })
      return
    }

    setMode(newMode)
    
    if (newMode === "video") {
      setIsVideoCallStarted(true)
      // Set session start time for video usage tracking
      setSessionStartTime(new Date())
    } else {
      setIsVideoCallStarted(false)
      setIsCallActive(false)
    }
  }

  // Clean up orphaned video call tracking on mount (handles page reload scenario)
  useEffect(() => {
    if (!isClient || !user) return

    const checkOrphanedCall = async () => {
      const activeCallKey = `videoCall_${user.id}`
      const activeCallData = localStorage.getItem(activeCallKey)
      
      if (activeCallData) {
        // Clean up localStorage - sessions are counted on call start, not end
        localStorage.removeItem(activeCallKey)
      }
    }

    checkOrphanedCall()
  }, [isClient, user])

  const handleVideoCallStart = async () => {
    // Ensure sessionStartTime is set (should be set in handleModeChange, but double-check)
    if (!sessionStartTime && mode === "video") {
      setSessionStartTime(new Date())
    }
    
    // Count the session as soon as the call is initiated (when user clicks "Start Video Call")
    if (user && mode === "video") {
      try {
        const result = await usageService.incrementVideoSession(user.id)
        
        if (result.success) {
          // Refresh usage status to update UI
          await refreshUsage()
          
          // Get updated usage status for the toast message
          const updatedStatus = await usageService.getUsageStatus(user.id)
          const remaining = updatedStatus.videoSessionsRemaining
          
          // Now activate the call
          setIsCallActive(true)
          
          toast({
            title: "Video Call Started",
            description: `Session counted. ${remaining} session(s) remaining today.`,
            variant: "default"
          })
        } else {
          // If session increment failed, don't start the call
          toast({
            title: "Failed to Start Call",
            description: result.error || "Could not start video call. Please try again.",
            variant: "destructive"
          })
          // Don't set isCallActive to true, so call doesn't start
          return
        }
      } catch (error) {
        console.error('Error incrementing video session:', error)
        toast({
          title: "Error Starting Call",
          description: "Failed to start video call. Please try again.",
          variant: "destructive"
        })
        // Don't set isCallActive to true, so call doesn't start
        return
      }
    } else {
      // No user or not in video mode, just activate (shouldn't happen but handle gracefully)
      setIsCallActive(true)
    }
  }

  const handleFeedback = () => {
    // Handle feedback functionality
    console.log("Feedback clicked")
    // TODO: Implement feedback functionality
  }

  const handleAnalyzeConversation = () => {
    // Handle conversation analysis
    console.log("Analyze conversation clicked")
    // TODO: Implement conversation analysis
  }

  const startNewSession = () => {
    // Handle starting new session
    console.log("Start new session clicked")
    setMessages([])
    setInputMessage('')
    setIsLoadingResponse(false)
    setIsStreaming(false)
    // TODO: Implement new session logic
  }

  const handleVideoCallEnd = async () => {
    // Prevent duplicate calls
    if (isEndingCallRef.current && !isCallActive) {
      return
    }
    
    // Stop the call immediately to prevent further interactions
    setIsCallActive(false)
    setIsVideoCallStarted(false)
    
    // Note: Session was already counted when the call started (in handleVideoCallStart)
    // No need to update usage on call end anymore
    
    // Clean up localStorage
    if (user) {
      const activeCallKey = `videoCall_${user.id}`
      localStorage.removeItem(activeCallKey)
    }
    
    // Refresh usage status to update UI
    await refreshUsage()
    
    toast({
      title: "Call Ended",
      description: "Video call session completed.",
      variant: "default"
    })
  }

  if (!user) {
    return (
      <Card className="w-full">
        <CardContent className="p-8 text-center">
          <AlertTriangle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Authentication Required</h3>
          <p className="text-muted-foreground">Please log in to access the training interface.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Compact Training Mode & Scenario Info */}
      <Card className="mb-4">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between gap-4">
            {/* Left side - Scenario info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-2">
                <Avatar className="h-8 w-8 flex-shrink-0">
                  <AvatarImage src={scenario.character.avatar} alt={scenario.character.name} />
                  <AvatarFallback>{scenario.character.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <h3 className="font-semibold text-lg truncate">{scenario.title}</h3>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Badge variant="secondary" className="text-xs">{scenario.character.name}</Badge>
                    <span className="truncate">{scenario.character.role}</span>
                    <Clock className="h-3 w-3 flex-shrink-0" />
                    <span className="text-xs">Started {sessionStartTime ? new Date(sessionStartTime).toLocaleTimeString() : 'now'}</span>
                  </div>
                </div>
              </div>
              <p className="text-sm text-muted-foreground line-clamp-2">{scenario.description}</p>
            </div>
            
            {/* Right side - Mode selection */}
            <div className="flex-shrink-0">
              <div className="flex gap-2">
                <Button
                  variant={mode === "text" ? "default" : "outline"}
                  onClick={() => handleModeChange("text")}
                  size="sm"
                  disabled={isLoadingResponse || isStreaming}
                  className="px-3"
                >
                  <MessageSquare className="h-4 w-4 mr-1" />
                  Text
                </Button>
                <Button
                  variant={mode === "video" ? "default" : "outline"}
                  onClick={() => handleModeChange("video")}
                  size="sm"
                  disabled={isLoadingResponse || isStreaming || !canUseVideo}
                  className="px-3"
                >
                  <Video className="h-4 w-4 mr-1" />
                  Video
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Interface */}
      {mode === "text" ? (
        <Card className="flex-1 flex flex-col">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5" />
                Text Conversation
              </CardTitle>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={resetConversation}
                  disabled={isLoadingResponse || isStreaming}
                >
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Reset
                </Button>
                {isSpeechSupported && (
                  <Button
                    variant={isListening ? "default" : "outline"}
                    size="sm"
                    onClick={toggleSpeechRecognition}
                    disabled={isLoadingResponse || isStreaming}
                  >
                    {isListening ? (
                      <MicOff className="h-4 w-4 mr-2" />
                    ) : (
                      <Mic className="h-4 w-4 mr-2" />
                    )}
                    {isListening ? "Stop" : "Voice"}
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto space-y-4 mb-4 min-h-[300px] max-h-[500px]">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex gap-3 ${
                    message.sender === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  {message.sender === "ai" && (
                    <Avatar className="h-8 w-8 flex-shrink-0">
                      <AvatarImage src={scenario.character.avatar} alt={scenario.character.name} />
                      <AvatarFallback>{scenario.character.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                  )}
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      message.sender === "user"
                        ? "bg-blue-500 text-white"
                        : "bg-gray-100 text-gray-900"
                    }`}
                  >
                    <FormattedMessage content={message.content} />
                    <div className={`text-xs mt-1 ${
                      message.sender === "user" ? "text-blue-100" : "text-gray-500"
                    }`}>
                      {message.timestamp.toLocaleTimeString()}
                    </div>
                  </div>
                  {message.sender === "user" && (
                    <Avatar className="h-8 w-8 flex-shrink-0">
                      <AvatarImage src={user?.user_metadata?.avatar_url} alt="You" />
                      <AvatarFallback className="bg-blue-500 text-white text-xs font-medium">
                        {user?.user_metadata?.full_name 
                          ? user.user_metadata.full_name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
                          : user?.email?.split('@')[0].slice(0, 2).toUpperCase() || 'U'
                        }
                      </AvatarFallback>
                    </Avatar>
                  )}
                </div>
              ))}
              {isLoadingResponse && (
                <div className="flex gap-3 justify-start">
                  <Avatar className="h-8 w-8 flex-shrink-0">
                    <AvatarImage src={scenario.character.avatar} alt={scenario.character.name} />
                    <AvatarFallback>{scenario.character.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div className="bg-gray-100 rounded-lg p-3">
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
                      <span className="text-sm text-gray-600">Thinking...</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="space-y-2">
              {interimText && (
                <div className="text-sm text-gray-500 italic">
                  Listening: {interimText}
                </div>
              )}
              <div className="flex gap-2">
                <Textarea
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={`Type your message to ${scenario.character.name}...`}
                  className="flex-1 min-h-[60px] resize-none"
                  disabled={isLoadingResponse || isStreaming || !canSendMessage}
                />
                <Button
                  onClick={sendMessage}
                  disabled={!inputMessage.trim() || isLoadingResponse || isStreaming || !canSendMessage}
                  className="self-end"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
              {!canSendMessage && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    You've reached your daily message limit. Upgrade to Pro for more messages.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="flex-1">
          <CardContent className="p-0 h-[600px]">
            <VideoCallInterfaceV2
              character={{
                name: scenario.character.name,
                role: scenario.character.role,
                avatar: scenario.character.avatar,
                status: characterStatus,
              }}
              isCallActive={isCallActive}
              onStartCall={handleVideoCallStart}
              onEndCall={handleVideoCallEnd}
              scenarioTitle={scenario.title}
            />
          </CardContent>
        </Card>
      )}

      {/* Feedback Section - Show in both text and video modes */}
      <Card className="mt-4">
        <Collapsible open={isFeedbackOpen} onOpenChange={setIsFeedbackOpen}>
          <CollapsibleTrigger asChild>
            <CardHeader className="cursor-pointer hover:bg-gray-50/50 transition-colors">
              <CardTitle className="text-lg flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-purple-600" />
                  AI Feedback
                </div>
                {isFeedbackOpen ? (
                  <ChevronUp className="h-5 w-5 text-gray-500" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-gray-500" />
                )}
              </CardTitle>
              <CardDescription>
                Get personalized feedback on your conversation performance
              </CardDescription>
            </CardHeader>
          </CollapsibleTrigger>
          <CollapsibleContent className="overflow-hidden transition-all duration-300 ease-in-out">
            <CardContent>
              <div className="space-y-4">
                {/* Communication Analysis Info */}
                <div className="p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg border border-purple-200">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                        <Brain className="h-4 w-4 text-purple-600" />
                      </div>
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900 mb-1">Communication Analysis</h4>
                      <p className="text-sm text-gray-600 mb-2">
                        AI will analyze your conversation and provide feedback on:
                      </p>
                      <ul className="text-sm text-gray-600 space-y-1">
                        <li>• Communication clarity and effectiveness</li>
                        <li>• Emotional intelligence and empathy</li>
                        <li>• Leadership and management skills</li>
                        <li>• Areas for improvement and growth</li>
                      </ul>
                    </div>
                  </div>
                </div>
                
                {/* Action Buttons Row */}
                <div className="flex gap-3 flex-wrap">
                  <Button onClick={handleFeedback} variant="outline" className="flex items-center gap-2">
                    <ThumbsUp className="h-4 w-4" />
                    Feedback
                  </Button>
                  <Button onClick={handleAnalyzeConversation} variant="outline" className="flex items-center gap-2">
                    <Activity className="h-4 w-4" />
                    Analyze Conversation
                  </Button>
                  <Button onClick={startNewSession} variant="outline" className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4" />
                    Start New
                  </Button>
                </div>
                
                {/* Status Indicator */}
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></div>
                    <span className="text-sm text-gray-600">
                      {mode === "video" 
                        ? "Ready to analyze your video conversation" 
                        : "Ready to analyze your conversation"
                      }
                    </span>
                  </div>
                  <div className="text-xs text-gray-500">
                    {mode === "video" 
                      ? (isCallActive ? "Video call in progress" : "Start video call to get feedback")
                      : (messages.length > 0 ? `${messages.length} messages to analyze` : 'Start chatting to get feedback')
                    }
                  </div>
                </div>
              </div>
            </CardContent>
          </CollapsibleContent>
        </Collapsible>
      </Card>
    </div>
  )
}
