"use client"

import React, { useState, useEffect, useRef, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { VideoCallInterfaceV2 } from "./video-call-interface-v2"
import { MessageSquare, Video, Send, RotateCcw, MessageCircle, BarChart3, AlertTriangle, Mic, MicOff, RefreshCw, ThumbsUp, Activity } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { openAIService } from "@/lib/openai-service"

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
  
  // Refs for scrolling and speech recognition
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<any>(null)
  const pauseTimerRef = useRef<NodeJS.Timeout | null>(null)
  const initialTextRef = useRef("")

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
    if (isClient) {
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
  }, [isClient, scenario])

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
  }

  const sendMessage = async () => {
    // Demo build: chat is turned off. The button stays clickable but does nothing.
    return

    if (!inputMessage.trim() || isLoadingResponse || isStreaming) return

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
      // Send message to ChatGPT with streaming
      await openAIService.sendMessage(scenarioKey, userMessage, (chunk: string) => {
        // Update the streaming message content
        setStreamingMessage(prev => {
          const newContent = prev + chunk
          
          // Update the actual message in the messages array
          setMessages(currentMessages => 
            currentMessages.map(msg => 
              msg.id === aiMessageId 
                ? { ...msg, content: newContent }
                : msg
            )
          )
          
          return newContent
        })
      })
      
      setCharacterStatus("listening")
      setIsLoadingResponse(false)
      setIsStreaming(false)
      setStreamingMessage("")
      
    } catch (error) {
      console.error('Error getting AI response:', error)
      setCharacterStatus("listening")
      setIsLoadingResponse(false)
      setIsStreaming(false)
      setStreamingMessage("")
      
      // Update the AI message with error content
      setMessages(prev => 
        prev.map(msg => 
          msg.id === aiMessageId 
            ? { ...msg, content: "I apologize, but I'm having trouble responding right now. Could you please try again?" }
            : msg
        )
      )
    }
  }

  const startNewSession = () => {
    // Stop any ongoing speech recognition
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop()
    }
    
    // Clear pause timer and reset text references
    if (pauseTimerRef.current) {
      clearTimeout(pauseTimerRef.current)
    }
    initialTextRef.current = ""
    
    // Clear and reinitialize ChatGPT conversation
    const scenarioKey = getScenarioKey(scenario.title)
    if (scenarioKey) {
      openAIService.clearConversation(scenarioKey)
      // Don't send a confusing initialization message - let the API handle the role context
      // The API route now has proper scenario-specific context based on ai_agent.py
    }

    setMessages([])
    setCharacterStatus("listening")
    setIsCallActive(false)
    setIsVideoCallStarted(false)
    setIsListening(false)
    setInputMessage("")
    setInterimText("")
    setIsLoadingResponse(false)
    setIsStreaming(false)
    setStreamingMessage("")
    
    // Add initial AI message for new session
    setTimeout(() => {
      addInitialAIMessage()
    }, 100)
  }

  const handleEndCall = () => {
    setIsCallActive(false)
    setIsVideoCallStarted(false)
    setMode("text")
  }

  const handleVideoModeSwitch = () => {
    setMode("video")
    setIsCallActive(true)
    setIsVideoCallStarted(true)
  }

  const startVoiceInput = useCallback(() => {
    if (!recognitionRef.current || !isSpeechSupported) return
    
    if (isListening) {
      // Stop listening
      if (pauseTimerRef.current) {
        clearTimeout(pauseTimerRef.current)
      }
      recognitionRef.current.stop()
      setInterimText("")
    } else {
      // Start listening - save current text as initial text
      initialTextRef.current = inputMessage.trim() + (inputMessage.trim() ? ' ' : '')
      setInterimText("")
      
      console.log('🎤 TEXT INPUT: Starting voice input from existing text:', {
        existingText: initialTextRef.current,
        timestamp: new Date().toISOString()
      })
      
      try {
        recognitionRef.current.start()
      } catch (error) {
        console.error("Speech recognition start failed:", error)
      }
    }
  }, [isListening, isSpeechSupported, inputMessage])

  const handleFeedback = () => {
    // Handle feedback functionality
    console.log("Feedback clicked")
  }

  const handleAnalyzeConversation = () => {
    // Handle conversation analysis
    console.log("Analyze conversation clicked")
  }

  const getStatusColor = () => {
    if (characterStatus === "listening") return "bg-green-500"
    if (characterStatus === "thinking") return "bg-yellow-500"
    if (characterStatus === "speaking") return "bg-blue-500"
    return "bg-gray-500"
  }

  if (!isClient) {
    return (
      <div className="flex flex-1 flex-col gap-6">
        <div className="animate-pulse space-y-4">
          <div className="h-12 bg-gray-200 rounded"></div>
          <div className="h-20 bg-gray-200 rounded"></div>
          <div className="h-96 bg-gray-200 rounded"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* Mode Toggle */}
      <div className="flex gap-2">
        <Button variant={mode === "text" ? "default" : "outline"} onClick={() => setMode("text")} className="flex-1">
          <MessageSquare className="h-4 w-4 mr-2" />
          Text Chat Mode
        </Button>
        <Button
          variant={mode === "video" ? "default" : "outline"}
          onClick={handleVideoModeSwitch}
          className="flex-1"
        >
          <Video className="h-4 w-4 mr-2" />
          Video Call Mode
        </Button>
      </div>

      {/* Scenario Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">Scenario: {scenario.title}</CardTitle>
          <CardDescription>{scenario.description}</CardDescription>
        </CardHeader>
      </Card>

      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>Your responses are not saved or reviewed unless you choose to share them.</AlertDescription>
      </Alert>

      {mode === "text" ? (
        /* Text Chat Interface - Full Width */
        <div className="flex flex-col gap-4">
          <Card className="h-[500px] flex flex-col">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarImage src={scenario.character.avatar || "/placeholder.svg"} />
                    <AvatarFallback>{scenario.character.name[0]}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold">{scenario.character.name}</p>
                    <p className="text-sm text-muted-foreground">{scenario.character.role}</p>
                  </div>
                </div>
                {/* Status indicator */}
                <Badge variant="outline" className="flex items-center gap-1">
                  <div className={`w-2 h-2 rounded-full ${getStatusColor()}`}></div>
                  <span className="text-xs">{characterStatus}</span>
                  {isListening && <Mic className="h-3 w-3 ml-1 text-red-500 animate-pulse" />}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="flex-1 flex flex-col min-h-0">
              <div className="flex-1 overflow-y-auto space-y-4 mb-4 max-h-[350px] pr-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-lg p-3 ${
                        message.sender === "user" ? "bg-blue-600 text-white" : "bg-muted"
                      }`}
                    >
                      <FormattedMessage content={message.content} />
                      <p
                        className={`text-xs mt-1 ${
                          message.sender === "user" ? "text-blue-100" : "text-muted-foreground"
                        }`}
                      >
                        {message.timestamp.toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                ))}
                
                {/* Typing indicator for streaming responses */}
                {isStreaming && (
                  <div className="flex justify-start">
                    <div className="max-w-[80%] rounded-lg bg-muted px-3 py-2 text-sm">
                      <div className="flex items-center gap-2">
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={scenario.character.avatar || "/placeholder.svg"} />
                          <AvatarFallback className="text-xs">{scenario.character.name[0]}</AvatarFallback>
                        </Avatar>
                        <div className="flex gap-1">
                          <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                          <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                          <div className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                        </div>
                        <span className="text-xs text-muted-foreground">typing...</span>
                      </div>
                    </div>
                  </div>
                )}
                
                <div ref={messagesEndRef} />
              </div>

              <div className="flex gap-2">
                <Textarea
                  placeholder="Type your response or use voice input..."
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendMessage())}
                  className="min-h-[60px] flex-1"
                />
                <div className="flex flex-col gap-2">
                  <Button 
                    onClick={startVoiceInput}
                    variant={isListening ? "destructive" : "outline"}
                    disabled={!isSpeechSupported}
                    size="lg"
                    className="h-[30px]"
                    title={isSpeechSupported ? (isListening ? "Stop voice input" : "Start voice input") : "Speech recognition not supported"}
                  >
                    {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </Button>
                  <Button 
                    onClick={sendMessage} 
                    size="lg" 
                    className="h-[30px]"
                    disabled={isLoadingResponse || isStreaming || !inputMessage.trim()}
                  >
                    {(isLoadingResponse || isStreaming) ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons Row */}
          <div className="flex gap-3 flex-wrap">
            <Button onClick={startNewSession} variant="outline" className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4" />
              Start New
            </Button>
            <Button onClick={handleFeedback} variant="outline" className="flex items-center gap-2">
              <ThumbsUp className="h-4 w-4" />
              Feedback
            </Button>
            <Button onClick={handleAnalyzeConversation} variant="outline" className="flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Analyze Conversation
            </Button>
          </div>
        </div>
      ) : (
        /* Video Call Interface - Full Width */
        <div className="flex flex-col gap-4">
          <div className="h-[500px]">
            <VideoCallInterfaceV2
              character={{
                ...scenario.character,
                status: characterStatus,
              }}
              isCallActive={isCallActive}
              onEndCall={handleEndCall}
              onToggleMic={() => console.log("Mic toggled")}
              onToggleVideo={() => console.log("Video toggled")}
              scenarioTitle={scenario.title}
            />
          </div>

          {/* Action Buttons Row */}
          <div className="flex gap-3 flex-wrap">
            <Button onClick={startNewSession} variant="outline" className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4" />
              Start New
            </Button>
            <Button onClick={handleFeedback} variant="outline" className="flex items-center gap-2">
              <ThumbsUp className="h-4 w-4" />
              Feedback
            </Button>
            <Button onClick={handleAnalyzeConversation} variant="outline" className="flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Analyze Conversation
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
