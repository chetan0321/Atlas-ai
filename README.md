# Atlas.AI

> An AI-powered full-stack web application builder — from idea to generated code in minutes.

Atlas.AI researches your idea first, builds a visual blueprint you can edit, runs a pre-build risk audit, then generates application code using a squad of specialized AI agents.

---

## Live App

- **Production:** [https://atlas-ai-inky.vercel.app](https://atlas-ai-inky.vercel.app)

---

## How It Works

```
User describes idea
       ↓
Atlas streams a structured Research Brief (competitors, MVP features, stack, pitfalls)
       ↓
Blueprint generated (pages, features, API routes, DB tables, complexity tier)
       ↓
User edits the plan (Blueprint Editor + visual Intent Graph)
       ↓
Risk Radar flags security, cost, compliance, and accessibility issues
       ↓
Multi-Agent Build Squad runs parallel agents (Frontend, Backend, Schema, Security, Tests)
       ↓
Coordinator reviews and reconciles generated files
       ↓
Inspect generated code in FileViewer or download as a ZIP bundle
```

---

## Features

### Built on `main`
- **Authentication Flow** — Dark-themed email/password login, signup, forgot-password, reset-password (with password visibility toggles), plus Google/GitHub OAuth via Supabase SSR
- **Research Engine** — Streams a structured product/technical research brief using Groq (`qwen/qwen3.8-27b`) with API key rotation
- **Blueprint Generator & Editor** — Generates structured JSON plans (pages, features, API routes, DB tables, tier 1–3) with inline editing
- **Intent Graph** — Interactive ReactFlow + Dagre visual graph view of pages, features, and tables
- **Risk Radar** — Pre-build security, cost, compliance, and accessibility audit with dismissible findings
- **Multi-Agent Build Squad** — Parallel serverless generation routes (`/api/generate/init`, `/api/generate/agent`, `/api/generate/coordinator`, `/api/generate/files`) built for Vercel's 60s function timeout
- **Code Inspection & ZIP Download** — Browse generated files by agent and export a bundled ZIP project
- **Dashboard & Sidebar** — Real-time Supabase project sidebar, search, status badges, and project resume flow

### Planned / Roadmap
- **App DNA Marketplace (`/dna`)** — Forkable public blueprints
- **Atlas Studio** — Split-screen Monaco editor + live preview + AI chat
- **One-Click Deploy** — Automated GitHub repo creation + Vercel deployment
- **Live User Simulation** — AI personas testing deployed apps with Playwright
- **Stripe Billing & Resend Emails**

*(Experimental template engine work is kept on the `dev` branch.)*

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | JavaScript (React 19) |
| Styling | Tailwind CSS v4 |
| UI Components | Shadcn / Radix UI + Lucide Icons |
| AI | Groq SDK (`qwen/qwen3.8-27b`) with multi-key rotation |
| Auth + Database | Supabase (`@supabase/ssr`, `@supabase/supabase-js`) |
| Visual Graph Editor | ReactFlow + Dagre |
| Export Bundling | JSZip |
| Deployment | Vercel |

*(SDKs installed for upcoming roadmap phases: `@monaco-editor/react`, `octokit`, `resend`, `stripe`.)*

---

## Getting Started

### Prerequisites
- Node.js 20+
- A Supabase project ([supabase.com](https://supabase.com))
- A Groq API key ([console.groq.com](https://console.groq.com))

### Installation

1. **Clone the repo**
   ```bash
   git clone https://github.com/chetan0321/Atlas-ai.git
   cd Atlas-ai
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**

   Create `.env.local` with your keys:
   ```env
   # Groq AI (key rotation supports up to 3 keys)
   GROQ_API_KEY=gsk_your_key_here
   GROQ_API_KEY_2=gsk_optional_backup_key
   GROQ_API_KEY_3=gsk_optional_backup_key

   # Supabase
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

---

## Project Structure

```
atlas-ai/
├── app/
│   ├── (auth)/                  # Login, signup, forgot-password, reset-password
│   ├── (app)/                   # Authenticated app routes
│   │   ├── dashboard/           # Project dashboard
│   │   └── build/               # Research → Blueprint → Risk → Build Squad flow
│   ├── auth/callback/           # Supabase OAuth callback handler
│   ├── api/
│   │   ├── research/            # Streaming research brief endpoint
│   │   ├── blueprint/generate/  # Blueprint JSON generation
│   │   ├── risk/                # Risk Radar analysis
│   │   ├── project/             # create, save, [id] routes
│   │   └── generate/            # init, agent, coordinator, files routes
│   ├── layout.js
│   └── page.js                  # Public landing page
├── components/
│   ├── blueprint/               # BlueprintEditor, IntentGraph, CustomNode
│   ├── dashboard/               # DashboardClient
│   ├── generate/                # BuildSquad, FileViewer
│   ├── layout/                  # Sidebar
│   ├── risk/                    # RiskReport
│   ├── ui/                      # Shadcn UI primitives
│   └── AtlasLogo.jsx
├── lib/
│   ├── ai/                      # Groq client with key rotation (qwen/qwen3.8-27b)
│   ├── intentgraph/             # Blueprint ↔ ReactFlow conversion & Dagre layout
│   ├── supabase/                # Browser, server, and admin Supabase clients
│   └── zip/                     # JSZip project bundler
├── proxy.js                     # Route protection & auth redirect proxy
├── next.config.mjs
└── package.json
```

---

## License

MIT License
