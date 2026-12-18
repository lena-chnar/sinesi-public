# Sinesi: AI management training

Sinesi is a web app for practising difficult workplace conversations. A manager picks a scenario, such as a performance review or a conflict between team members, and talks it through with an AI character who plays the employee. They can type in a chat, or hold a spoken conversation with a video avatar.

> **This repository is a demo build.** Every screen is there to look at, but the **chat and video avatar are switched off**: their buttons do nothing and the `/api/chat` route never calls OpenAI. The original code is still in place, under a `// Demo build` comment at the top of each of these functions.

## Features

- **Training scenarios:** performance review, conflict resolution, promotion talk, remote team productivity, difficult conversations, plus custom scenarios.
- **Text chat** with an AI character that stays in role, built on OpenAI GPT-4o with streamed replies *(off in this demo)*.
- **Video avatar mode** using D-ID's agent SDK, with browser speech recognition *(off in this demo)*.
- **Context profiles** that tell the AI about the user's industry, team size and work setup.
- **Progress tracking** and daily usage limits per plan.
- **Accounts** with Supabase Auth, and row-level security on every table.

## Tech stack

- [Next.js](https://nextjs.org/) 15 (App Router), React 19, TypeScript
- Tailwind CSS and [shadcn/ui](https://ui.shadcn.com/)
- [Supabase](https://supabase.com/) for the database and authentication
- OpenAI API (chat) and D-ID (video avatar)
- Deployed on Vercel

## Project layout

```
app/          Pages and the /api/chat route
components/   UI, including the chat and video-call screens
lib/          Supabase clients and the OpenAI, D-ID and usage services
database-schema.sql   Tables, row-level security policies and usage functions
ai_agent.py   The original Python prototype of the conversation agent
```

## Running it locally

1. Install dependencies: `pnpm install`
2. Create a Supabase project and run `database-schema.sql` in its SQL editor.
3. Create a `.env.local` file:

   ```
   NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```

4. Start the dev server: `pnpm dev`, then open http://localhost:3000

Chat and the avatar stay off in this build, so no OpenAI or D-ID keys are needed.

## License

Copyright © 2025–2026. All rights reserved. The code is published to show the work; it is not licensed for reuse.
