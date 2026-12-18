import { createBrowserClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// Shared browser client singleton. Supabase's GoTrueClient takes a lock on
// shared storage for the project; creating more than one instance in the
// same browser context causes queries to hang until that lock is released.
let browserClient: ReturnType<typeof createBrowserClient> | undefined

export const createClientComponentClient = () => {
  if (!browserClient) {
    browserClient = createBrowserClient(supabaseUrl, supabaseAnonKey)
  }
  return browserClient
}

// Database types
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          full_name: string | null
          job_title: string | null
          company: string | null
          created_at: string
          updated_at: string
          subscription_tier: 'free' | 'pro' | 'enterprise'
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          job_title?: string | null
          company?: string | null
          created_at?: string
          updated_at?: string
          subscription_tier?: 'free' | 'pro' | 'enterprise'
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          job_title?: string | null
          company?: string | null
          created_at?: string
          updated_at?: string
          subscription_tier?: 'free' | 'pro' | 'enterprise'
        }
      }
      chat_sessions: {
        Row: {
          id: string
          user_id: string
          scenario_type: string
          scenario_title: string
          scenario_description: string
          character_name: string
          character_role: string
          mode: 'text' | 'video'
          created_at: string
          updated_at: string
          completed_at: string | null
          duration_seconds: number | null
        }
        Insert: {
          id?: string
          user_id: string
          scenario_type: string
          scenario_title: string
          scenario_description: string
          character_name: string
          character_role: string
          mode: 'text' | 'video'
          created_at?: string
          updated_at?: string
          completed_at?: string | null
          duration_seconds?: number | null
        }
        Update: {
          id?: string
          user_id?: string
          scenario_type?: string
          scenario_title?: string
          scenario_description?: string
          character_name?: string
          character_role?: string
          mode?: 'text' | 'video'
          created_at?: string
          updated_at?: string
          completed_at?: string | null
          duration_seconds?: number | null
        }
      }
      chat_messages: {
        Row: {
          id: string
          session_id: string
          role: 'user' | 'assistant'
          content: string
          timestamp: string
          is_final: boolean
          message_type: 'text' | 'speech'
        }
        Insert: {
          id?: string
          session_id: string
          role: 'user' | 'assistant'
          content: string
          timestamp?: string
          is_final?: boolean
          message_type?: 'text' | 'speech'
        }
        Update: {
          id?: string
          session_id?: string
          role?: 'user' | 'assistant'
          content?: string
          timestamp?: string
          is_final?: boolean
          message_type?: 'text' | 'speech'
        }
      }
      usage_tracking: {
        Row: {
          id: string
          user_id: string
          date: string
          messages_sent: number
          video_sessions_used: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          date: string
          messages_sent?: number
          video_sessions_used?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          date?: string
          messages_sent?: number
          video_sessions_used?: number
          created_at?: string
          updated_at?: string
        }
      }
      user_profiles: {
        Row: {
          id: string
          user_id: string
          profile_name: string
          location: string | null
          department: string | null
          industry: string | null
          team_size: string | null
          company_size: string | null
          work_arrangement: string | null
          culture_preferences: any | null
          glossary: any | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          profile_name: string
          location?: string | null
          department?: string | null
          industry?: string | null
          team_size?: string | null
          company_size?: string | null
          work_arrangement?: string | null
          culture_preferences?: any | null
          glossary?: any | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          profile_name?: string
          location?: string | null
          department?: string | null
          industry?: string | null
          team_size?: string | null
          company_size?: string | null
          work_arrangement?: string | null
          culture_preferences?: any | null
          glossary?: any | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}
