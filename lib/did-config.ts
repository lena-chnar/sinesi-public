export const DID_CONFIG = {
  // 🚨 IMPORTANT: Set these environment variables in your .env.local file!
  // 
  // Step 1: Go to https://studio.d-id.com
  // Step 2: Create an agent (choose appearance, voice, personality)
  // Step 3: Go to Account settings → Generate API Key
  // Step 4: Go to your agent → Embed/Share → Copy client key and agent ID
  // Step 5: Add http://localhost:3000 to allowed domains in agent settings
  //
  // Create .env.local file with:
  // NEXT_PUBLIC_DID_CLIENT_KEY=your-client-key-here  
  // NEXT_PUBLIC_DID_AGENT_ID=your-agent-id-here
  
  CLIENT_KEY: process.env.NEXT_PUBLIC_DID_CLIENT_KEY ?? '',
  AGENT_ID: process.env.NEXT_PUBLIC_DID_AGENT_ID ?? '',
  
  // Stream options
  STREAM_OPTIONS: {
    compatibilityMode: 'auto',
    streamWarmup: true,
  },
} 