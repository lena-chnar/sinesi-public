import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

// Allow enough time for a full GPT-4o streaming response on Vercel's
// serverless runtime (default function timeout is too short for this).
export const maxDuration = 60

export async function POST(request: NextRequest) {
  // Demo build: chat is turned off. Answer with an empty response and never call OpenAI.
  return new NextResponse(null, { status: 204 })

  try {
    // Check if API key is configured
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: 'OpenAI API key not configured' },
        { status: 500 }
      )
    }

    // Initialize OpenAI client inside the function to avoid build-time issues
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })

    const body = await request.json()
    const { messages, scenarioKey, isShortResponse = false } = body

    // Scenario-specific role definitions with context based on ai_agent.py
    const scenarioRoles: Record<string, string> = {
      'performance-review': 'You are an employee whose performance has declined over the past 6 months. You\'re meeting with your manager for a performance review. You\'re aware there might be issues to discuss but you may be defensive or have explanations.',
      'conflict-resolution': 'You are a team member involved in a conflict situation with colleagues. You\'re meeting with your manager to discuss the team dynamics and project approach disagreements. You have your own perspective on the conflict.',
      'promotion': 'You are an ambitious employee who has been asking about promotion opportunities. You\'re meeting with your manager to discuss career growth and advancement. You feel you deserve a promotion and may be frustrated about advancement opportunities.',
      'remote-team': 'You are a remote employee whose productivity has declined recently due to focus issues and distractions at home. You\'re meeting with your manager to discuss your remote work challenges.',
      'difficult-conversations': 'You are a team member who needs to have a difficult conversation with your manager about a sensitive workplace issue or situation. You may be nervous, defensive, or have concerns to express.'
    }

    const scenarioRole = scenarioRoles[scenarioKey] || 'You are a team member in a management training scenario.'

    // Validate request body
    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: 'Messages array is required' },
        { status: 400 }
      )
    }

    if (!scenarioKey) {
      return NextResponse.json(
        { error: 'Scenario key is required' },
        { status: 400 }
      )
    }

    // Create system prompt based on ai_agent.py - AI acts as EMPLOYEE responding to MANAGER
    const improvedSystemPrompt = `You are an AI assistant for management training simulating a real person in workplace scenarios. 

${scenarioRole}

Your responses must be:
1. Brief and to the point - match the length of the user's message
2. Conversational, casual, and natural - avoid formal language or corporate speak
3. Realistic - respond like a real person would in a conversation
4. Informal - use contractions (I'm, can't, don't) and everyday language

Important guidelines:
- Keep responses under 2-3 sentences for short inputs
- Don't use phrases like "I believe that" or "I appreciate"
- Respond directly without excessive explanation
- Sound like a real colleague, not a professional coach
- Use simple, direct language
- Avoid long analytical responses
- ${isShortResponse ? 'Keep this response brief (1-2 sentences)' : 'Provide a natural response (2-3 sentences)'}
- Stay in character as this employee throughout the conversation
- Express the emotions, concerns, and perspectives that this character would realistically have
- Don't be overly agreeable - real employees have their own viewpoints and may be defensive, frustrated, or concerned

IMPORTANT: You are the EMPLOYEE/TEAM MEMBER responding to your MANAGER, not the other way around.

IMPORTANT: If the user submits content that is inappropriate, abusive, discriminatory, racist, homophobic, sexist, harmful, or contains offensive language, respond with a message refusing to engage with such content and explaining that this is a professional training environment. DO NOT respond to the actual content of inappropriate messages.`

    // Make request to OpenAI with streaming
    let stream
    try {
      stream = await openai.chat.completions.create({
        model: 'gpt-4o', // Using GPT-4o like in ai_agent.py
        messages: [
          ...messages,
          {
            role: 'system',
            content: improvedSystemPrompt
          }
        ],
        temperature: 0.7, // Same as ai_agent.py
        max_tokens: isShortResponse ? 80 : 200, // Dynamic based on response type like ai_agent.py
        presence_penalty: 0.6,
        frequency_penalty: 0.3,
        stream: true, // Enable streaming
      })
    } catch (openaiError: any) {
      console.error('OpenAI API request error:', openaiError)
      
      // Handle specific OpenAI API errors
      if (openaiError instanceof OpenAI.APIError) {
        return NextResponse.json(
          { error: `OpenAI API error: ${openaiError.message}` },
          { status: openaiError.status || 500 }
        )
      }
      
      // Handle other errors (network, timeout, etc.)
      return NextResponse.json(
        { error: `Failed to connect to OpenAI: ${openaiError.message || 'Unknown error'}` },
        { status: 500 }
      )
    }

    // Create a readable stream to send back to the client
    const encoder = new TextEncoder()
    const readable = new ReadableStream({
      async start(controller) {
        try {
          let hasContent = false
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content || ''
            if (content) {
              hasContent = true
              // Send each chunk as it arrives
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content })}\n\n`))
            }
          }
          
          // If no content was received, there might be an error
          if (!hasContent) {
            console.warn('No content received from OpenAI stream')
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: "I apologize, but I'm having trouble responding right now. Please try again." })}\n\n`))
          }
          
          // Send end signal
          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
        } catch (error) {
          console.error('Streaming error:', error)
          // Send error message to client before closing
          const errorMessage = error instanceof Error ? error.message : 'Unknown streaming error'
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: errorMessage })}\n\n`))
          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
        } finally {
          controller.close()
        }
      },
    })

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    })

  } catch (error) {
    console.error('OpenAI API error:', error)
    
    // Handle specific OpenAI errors
    if (error instanceof OpenAI.APIError) {
      return NextResponse.json(
        { error: `OpenAI API error: ${error.message}` },
        { status: error.status || 500 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
