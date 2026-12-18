#!/usr/bin/env node

/**
 * Setup Verification Script for Sinesi AI Training Platform
 * 
 * This script checks if all required environment variables and configurations are set up correctly.
 * Run this script after setting up your Supabase project and environment variables.
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Sinesi AI Training Platform - Setup Verification\n');

// Check if .env.local exists
const envPath = path.join(process.cwd(), '.env.local');
const envExists = fs.existsSync(envPath);

if (!envExists) {
  console.log('❌ .env.local file not found');
  console.log('📝 Please create a .env.local file with the following variables:');
  console.log(`
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url-here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key-here
OPENAI_API_KEY=your-openai-api-key-here
NEXT_PUBLIC_DID_CLIENT_KEY=your-did-client-key-here
NEXT_PUBLIC_DID_AGENT_ID=your-did-agent-id-here
  `);
  process.exit(1);
}

// Read environment variables
require('dotenv').config({ path: envPath });

const requiredVars = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'OPENAI_API_KEY',
  'NEXT_PUBLIC_DID_CLIENT_KEY',
  'NEXT_PUBLIC_DID_AGENT_ID'
];

const missingVars = [];
const configuredVars = [];

requiredVars.forEach(varName => {
  const value = process.env[varName];
  if (!value || value.includes('your-') || value.includes('-here')) {
    missingVars.push(varName);
  } else {
    configuredVars.push(varName);
  }
});

console.log('📋 Environment Variables Check:');
console.log('================================');

if (configuredVars.length > 0) {
  console.log('✅ Configured variables:');
  configuredVars.forEach(varName => {
    console.log(`   ${varName}: ${process.env[varName].substring(0, 20)}...`);
  });
}

if (missingVars.length > 0) {
  console.log('\n❌ Missing or incomplete variables:');
  missingVars.forEach(varName => {
    console.log(`   ${varName}`);
  });
  console.log('\n📝 Please update your .env.local file with the correct values.');
}

// Check if database schema file exists
const schemaPath = path.join(process.cwd(), 'database-schema.sql');
const schemaExists = fs.existsSync(schemaPath);

console.log('\n🗄️  Database Schema Check:');
console.log('==========================');

if (schemaExists) {
  console.log('✅ database-schema.sql file found');
  console.log('📝 Please run this SQL in your Supabase SQL Editor to create the database schema');
} else {
  console.log('❌ database-schema.sql file not found');
}

// Check if required packages are installed
console.log('\n📦 Package Dependencies Check:');
console.log('==============================');

const packageJsonPath = path.join(process.cwd(), 'package.json');
if (fs.existsSync(packageJsonPath)) {
  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
  const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };
  
  const requiredPackages = [
    '@supabase/supabase-js',
    '@supabase/ssr',
    'next',
    'react',
    'typescript'
  ];
  
  requiredPackages.forEach(pkg => {
    if (dependencies[pkg]) {
      console.log(`✅ ${pkg}: ${dependencies[pkg]}`);
    } else {
      console.log(`❌ ${pkg}: Not installed`);
    }
  });
}

// Summary
console.log('\n📊 Setup Summary:');
console.log('==================');

const totalChecks = requiredVars.length + 1; // +1 for schema file
const passedChecks = configuredVars.length + (schemaExists ? 1 : 0);

console.log(`Environment Variables: ${configuredVars.length}/${requiredVars.length} configured`);
console.log(`Database Schema: ${schemaExists ? 'Ready' : 'Missing'}`);
console.log(`Overall Progress: ${passedChecks}/${totalChecks} checks passed`);

if (passedChecks === totalChecks) {
  console.log('\n🎉 All checks passed! Your setup is complete.');
  console.log('\n📋 Next Steps:');
  console.log('1. Run the database schema in your Supabase SQL Editor');
  console.log('2. Start the development server: npm run dev');
  console.log('3. Visit http://localhost:3000 to test the application');
} else {
  console.log('\n⚠️  Setup incomplete. Please address the issues above.');
  process.exit(1);
}
