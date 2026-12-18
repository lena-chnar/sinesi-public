// Simple verification script to check if environment variables are set
console.log('🔍 Verifying Sinesi AI Setup...\n')

const requiredEnvVars = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'OPENAI_API_KEY'
]

const optionalEnvVars = [
  'NEXT_PUBLIC_DID_CLIENT_KEY', 
  'NEXT_PUBLIC_DID_AGENT_ID'
]

console.log('📋 Required Environment Variables:')
let allRequired = true
requiredEnvVars.forEach(envVar => {
  const value = process.env[envVar]
  if (value) {
    console.log(`✅ ${envVar}: Set`)
  } else {
    console.log(`❌ ${envVar}: Missing`)
    allRequired = false
  }
})

console.log('\n📋 Optional Environment Variables:')
optionalEnvVars.forEach(envVar => {
  const value = process.env[envVar]
  if (value) {
    console.log(`✅ ${envVar}: Set`)
  } else {
    console.log(`⚠️  ${envVar}: Not set (optional)`)
  }
})

console.log('\n🔐 Authentication Status:')
if (allRequired) {
  console.log('✅ All required environment variables are set')
  console.log('✅ Authentication should work properly')
  console.log('✅ Database operations should work')
} else {
  console.log('❌ Missing required environment variables')
  console.log('❌ Please check your .env.local file')
  console.log('❌ Refer to SETUP_GUIDE.md for instructions')
}

console.log('\n🚀 Next Steps:')
console.log('1. Make sure Supabase project is set up')
console.log('2. Run the SQL schema from supabase-schema.sql')
console.log('3. Run the SQL functions from supabase-functions.sql')
console.log('4. Test login/register functionality')
console.log('5. Verify all pages require authentication')
