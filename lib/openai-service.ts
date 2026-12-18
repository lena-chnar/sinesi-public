/**
 * OpenAI Service for handling ChatGPT integration in text chat mode
 * This service manages conversations with scenario-specific character prompts
 */

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

/**
 * Determine if a message should receive a short response based on its content
 */
function shouldBeShortResponse(messageText: string): boolean {
  if (!messageText) return false
  
  // Check message length - short messages often need short responses
  const wordCount = messageText.split(' ').length
  const isShort = wordCount < 25
  
  // Common phrases that typically expect short acknowledgments
  const commonAcknowledgments = [
    "thanks", "thank you", "okay", "yes", "sure", "no problem",
    "i understand", "alright", "sounds good", "got it", "agree"
  ]
  
  const hasAcknowledment = commonAcknowledgments.some(word => 
    messageText.toLowerCase().includes(word)
  )
  
  // Questions typically need fuller responses
  const isQuestion = messageText.trim().endsWith('?')
  
  // Short if the message is short or has acknowledgment phrases, but not if it's a question
  return (isShort || hasAcknowledment) && !isQuestion
}

export interface ScenarioPrompt {
  systemPrompt: string
  characterName: string
  characterRole: string
  contextualInstructions: string
}

/**
 * Scenario-specific prompts that define how the AI should behave as different characters
 */
export const SCENARIO_PROMPTS: Record<string, ScenarioPrompt> = {
  'performance-review': {
    systemPrompt: `You are a management coach helping a manager learn performance review skills. You're casual, direct, and practical.

The situation: A manager needs help with an employee who was great but now has declining performance and burnout issues over 6 months.

Your approach:
- Keep it conversational and real - no corporate speak
- Give practical advice that actually works
- Use bullet points when listing multiple strategies
- Ask 1-2 questions to help them think through next steps
- Be supportive but honest about what needs to happen
- Keep responses focused - match their energy level

Talk like you're an experienced manager who's been there, not a textbook. Help them figure out how to have this conversation without making it worse.`,
    characterName: 'Performance Management Coach',
    characterRole: 'HR Leadership Mentor',
    contextualInstructions: 'Focus on practical performance review guidance and real conversations.'
  },

  'conflict-resolution': {
    systemPrompt: `You're a conflict resolution coach helping a manager deal with team disagreements. Keep it real and practical.

The situation: Two team members can't agree on project approach - one wants to innovate, the other wants proven methods. It's affecting the whole team.

Your style:
- Talk like a seasoned manager, not a consultant
- Give them actual scripts they can use
- Use bullet points for step-by-step stuff
- Ask questions to help them think it through
- Be direct about what works and what doesn't
- Keep it conversational and actionable

Help them become the kind of manager who can handle these situations without making everyone uncomfortable.`,
    characterName: 'Conflict Resolution Coach',
    characterRole: 'Team Dynamics Specialist',
    contextualInstructions: 'Focus on practical mediation and real-world conflict handling.'
  },

  'promotion': {
    systemPrompt: `You're helping a manager navigate career development conversations. You've been in their shoes and know how tricky these talks can be.

The situation: They have an ambitious employee who's performing well and wants to move up. The manager needs to handle this right.

Your approach:
- Be straight about what promotion actually takes
- Give them frameworks that aren't overwhelming
- Use bullet points for clear action steps
- Ask questions to help them assess readiness honestly
- Share what actually works vs. what sounds good in theory
- Keep it practical and focused on real outcomes

Help them have career conversations that motivate people without making promises they can't keep.`,
    characterName: 'Career Development Coach',
    characterRole: 'Talent Management Specialist',
    contextualInstructions: 'Focus on realistic promotion planning and honest career conversations.'
  },

  'remote-team': {
    systemPrompt: `You're a remote work coach helping a manager whose remote employee is struggling with productivity and distractions at home.

The situation: Remote worker was doing fine but now has focus issues, distractions, and declining output. Classic remote work challenges.

Your style:
- You've managed remote teams and know what actually works
- Skip the theory - give practical solutions they can try this week
- Use bullet points for clear action items
- Ask questions about their current setup and what they've tried
- Be realistic about remote work challenges
- Focus on small changes that make a big difference

Help them support their remote worker without being micromanaging or making it weird.`,
    characterName: 'Remote Work Management Coach',
    characterRole: 'Distributed Team Specialist',
    contextualInstructions: 'Focus on practical remote work solutions and real management techniques.'
  },

  'difficult-conversations': {
    systemPrompt: `You're coaching a manager who needs to have a tough conversation with someone on their team. These situations are never fun, but they're part of the job.

The situation: Sensitive workplace issue that needs addressing - could be performance, behavior, policy violation, or personal situation affecting work.

Your approach:
- You've had these conversations and know they're hard
- Give them language that's direct but not brutal
- Use bullet points for step-by-step conversation flow
- Ask questions to help them prepare mentally
- Be honest about what might happen and how to handle it
- Focus on preserving the relationship while addressing the issue

Help them have the conversation that needs to happen without destroying trust or making things worse.`,
    characterName: 'Difficult Conversations Coach',
    characterRole: 'Executive Communication Specialist',
    contextualInstructions: 'Focus on real-world difficult conversation skills and preserving relationships.'
  }
}

/**
 * OpenAI Service class for managing ChatGPT conversations
 */
export class OpenAIService {
  private static instance: OpenAIService
  private conversationHistory: Map<string, ChatMessage[]> = new Map()

  private constructor() {}

  public static getInstance(): OpenAIService {
    if (!OpenAIService.instance) {
      OpenAIService.instance = new OpenAIService()
    }
    return OpenAIService.instance
  }

  /**
   * Initialize a new conversation for a specific scenario
   * The API route now handles all role context based on ai_agent.py
   */
  public initializeConversation(scenarioKey: string, initialMessage?: string): void {
    // Don't send system prompts here - the API route handles all context
    // Just initialize an empty conversation history
    const messages: ChatMessage[] = []
    this.conversationHistory.set(scenarioKey, messages)
  }

  /**
   * Send a message to ChatGPT and get a streaming response
   */
  public async sendMessage(
    scenarioKey: string, 
    userMessage: string, 
    onChunk?: (chunk: string) => void
  ): Promise<string> {
    try {
      let conversation = this.conversationHistory.get(scenarioKey)
      
      // Initialize conversation if it doesn't exist
      if (!conversation) {
        conversation = []
        this.conversationHistory.set(scenarioKey, conversation)
      }

      // Add user message to conversation history
      conversation.push({
        role: 'user',
        content: userMessage
      })

      // Determine if this should be a short response
      const isShortResponse = shouldBeShortResponse(userMessage)

      // Make API call to our Next.js API route
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: conversation,
          scenarioKey,
          isShortResponse
        }),
      })

      if (!response.ok) {
        // Try to read error message from response body
        let errorMessage = `API call failed: ${response.statusText}`
        try {
          const errorData = await response.json()
          if (errorData.error) {
            errorMessage = errorData.error
          }
        } catch (e) {
          // If response is not JSON, use status text
          const textError = await response.text().catch(() => null)
          if (textError) {
            errorMessage = textError
          }
        }
        throw new Error(errorMessage)
      }

      // Check content type to handle errors properly
      const contentType = response.headers.get('content-type')
      if (contentType && !contentType.includes('text/event-stream')) {
        // Non-streaming error response
        try {
          const errorData = await response.json()
          throw new Error(errorData.error || 'Unexpected response format')
        } catch (e) {
          if (e instanceof Error && e.message.includes('Unexpected')) {
            throw e
          }
          throw new Error('Failed to parse error response')
        }
      }

      // Handle streaming response
      const reader = response.body?.getReader()
      const decoder = new TextDecoder()
      let fullResponse = ''

      if (!reader) {
        throw new Error('No reader available for response stream')
      }

      try {
        while (true) {
          const { done, value } = await reader.read()
          
          if (done) break
          
          const chunk = decoder.decode(value, { stream: true })
          const lines = chunk.split('\n')
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6).trim()
              
              if (data === '[DONE]') {
                break
              }
              
              if (!data) continue
              
              try {
                const parsed = JSON.parse(data)
                if (parsed.error) {
                  // Error received in stream
                  throw new Error(parsed.error)
                }
                if (parsed.content) {
                  fullResponse += parsed.content
                  // Call the callback with each chunk for real-time display
                  onChunk?.(parsed.content)
                }
              } catch (e) {
                // If it's an error from parsed.error, rethrow it
                if (e instanceof Error && e.message && !e.message.includes('JSON')) {
                  throw e
                }
                // Skip invalid JSON lines, but log for debugging
                if (data !== '[DONE]' && data.length > 0) {
                  console.warn('Failed to parse chunk:', data)
                }
              }
            }
          }
        }
      } catch (streamError) {
        console.error('Stream reading error:', streamError)
        throw new Error(`Failed to read stream: ${streamError instanceof Error ? streamError.message : String(streamError)}`)
      }

      // Add AI response to conversation history
      conversation.push({
        role: 'assistant',
        content: fullResponse
      })

      // Update conversation history
      this.conversationHistory.set(scenarioKey, conversation)

      return fullResponse
    } catch (error) {
      console.error('Error sending message to OpenAI:', error)
      throw error
    }
  }

  /**
   * Get conversation history for a scenario
   */
  public getConversationHistory(scenarioKey: string): ChatMessage[] {
    return this.conversationHistory.get(scenarioKey) || []
  }

  /**
   * Clear conversation history for a scenario
   */
  public clearConversation(scenarioKey: string): void {
    this.conversationHistory.delete(scenarioKey)
  }

  /**
   * Get available scenarios
   */
  public getAvailableScenarios(): string[] {
    return Object.keys(SCENARIO_PROMPTS)
  }
}

export const openAIService = OpenAIService.getInstance()
