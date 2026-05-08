# NexFounder — Developer Documentation
> Technical reference for engineers maintaining, extending, or deploying NexFounder.

---

## 1. Project Overview

**NexFounder** is a premium AI-powered startup ideation SaaS platform built on Next.js 15 App Router. Users describe their interests, skills, and budget — then multiple AI models compete to generate the best startup concept. A judge model then picks the strongest output with scored reasoning.

**Stack at a glance:**

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router, React 19) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS v4 + custom design tokens |
| Animations | Framer Motion 12 |
| UI Components | shadcn/ui-compatible (Button, Card) |
| Forms | React Hook Form + Zod v4 |
| AI Provider | OpenRouter (3-key rotation) |
| AI Models | Gemini 2.0 Flash · Claude 3.5 Haiku · GPT-4o Mini |
| Database | Microsoft SQL Server / Azure SQL (`mssql` driver) |
| Auth | JWT (`jsonwebtoken`) + HTTP-only cookies |
| Password Hashing | Node.js `crypto.scryptSync` (PBKDF, no bcrypt) |
| Rate Limiting | In-memory per-IP counter (`lib/api/rate-limit.ts`) |

---

## 2. Repository Structure

```
nexfounder/
├── app/                        # Next.js App Router pages & API
│   ├── (main)/                 # Route group — has SiteHeader + SiteFooter
│   │   ├── page.tsx            # Home page (/)
│   │   ├── dashboard/          # /dashboard — main SaaS workspace
│   │   ├── system/             # /system — admin/status page
│   │   └── validation/         # /validation — public validator
│   ├── login/                  # /login — outside (main) group, no header
│   ├── api/
│   │   ├── ai/                 # 7 AI generation endpoints
│   │   ├── auth/               # login, register, logout
│   │   ├── history/            # project history CRUD
│   │   ├── projects/           # saved projects CRUD
│   │   └── settings/           # user settings GET/PUT
│   ├── layout.tsx              # Root shell (html/body only)
│   ├── error.tsx               # Global error boundary
│   └── loading.tsx             # Global loading skeleton
│
├── components/
│   ├── auth/                   # LoginScreen component
│   ├── dashboard/              # All dashboard UI components
│   ├── layout/                 # SiteHeader, SiteFooter, Container, Section
│   ├── providers/              # ThemeProvider
│   ├── sections/               # Hero, CTA sections
│   └── ui/                     # Button, Card (base primitives)
│
├── lib/
│   ├── ai/
│   │   ├── client.ts           # OpenRouter + Google Gemini HTTP client
│   │   ├── ensemble.ts         # Multi-model parallel generation + judge
│   │   ├── models.ts           # Model registry + generation config resolver
│   │   ├── prompts.ts          # Prompt bundle builder (facade)
│   │   ├── schemas.ts          # Zod schemas for all AI inputs/outputs
│   │   ├── service.ts          # High-level AI service (used by API routes)
│   │   └── prompt-engineering/ # Prompt templates, registry, types, chain
│   ├── api/
│   │   ├── rate-limit.ts       # Per-IP in-memory rate limiter
│   │   └── response.ts         # ApiSuccess/ApiFailure types + helpers
│   ├── database/
│   │   ├── auth.ts             # readOptionalActorId (x-user-id header helper)
│   │   ├── client.ts           # SQL pool singleton (getSqlPool)
│   │   ├── schemas.ts          # Zod schemas for DB entities
│   │   └── service.ts          # All DB read/write functions
│   └── storage/
│       └── local-store.ts      # LocalStorage helpers (projects, history)
│
├── database/
│   └── sqlserver/
│       └── schema.sql          # Full idempotent DB schema
│
├── docs/                       # All documentation
├── public/                     # Static assets
├── scripts/
│   └── dev-stable.cjs          # Dev server wrapper (port cleanup + restart)
├── instrumentation.ts          # SQL pool pre-warm on server start
├── vercel.json                 # Vercel deployment config
├── tailwind.config.ts          # Design token extensions
├── next.config.ts              # Next.js config
└── .env.example                # Environment variable reference
```

---

## 3. Database Schema

4 tables in `dbo` schema. All guarded with `IF NOT EXISTS`.

### `dbo.users`
| Column | Type | Notes |
|---|---|---|
| `id` | `UNIQUEIDENTIFIER` | `NEWSEQUENTIALID()` default, PK |
| `email` | `NVARCHAR(320)` | Unique index |
| `display_name` | `NVARCHAR(100)` | |
| `password_hash` | `NVARCHAR(512)` | `salt:hash` format (scrypt) |
| `role` | `NVARCHAR(20)` | `user` or `admin` |
| `created_at` | `DATETIME2` | |
| `last_login_at` | `DATETIME2` | Updated on each login |

### `dbo.user_settings`
| Column | Type | Notes |
|---|---|---|
| `user_id` | `UNIQUEIDENTIFIER` | FK → users (CASCADE) |
| `auto_tech_stack` | `BIT` | Default 1 |
| `cache_insights` | `BIT` | Default 1 |
| `lean_recommendations` | `BIT` | Default 1 |
| `ensemble_mode` | `BIT` | Default 0 |
| `dark_animations` | `BIT` | Default 1 |
| `auto_save_history` | `BIT` | Default 1 |
| `updated_at` | `DATETIME2` | Auto-updated via trigger |

### `dbo.startup_projects`
Stores saved AI-generated startup concepts. 10 columns including JSON `startup_snapshot` and `profile_snapshot`.

### `dbo.project_history`
Audit trail for all AI generation events. `event_type` constrained to: `startup-generated`, `roadmap-generated`, `validation-scored`, `marketing-generated`, `tech-stack-generated`, `execution-plan-generated`.

---

## 4. Authentication Flow

```
User submits login form
  → POST /api/auth/login
    → validate with loginRequestSchema (Zod)
    → db.loginUser() — scrypt verify + timing-safe compare
    → sign JWT (7-day expiry, HS256)
    → Set-Cookie: nf_session=<token>; HttpOnly; SameSite=Strict
    → return { token } in body
  → Client stores token in sessionStorage("nf_token")
  → Client redirects to /dashboard

Protected routes (settings):
  → Read nf_session cookie OR Authorization: Bearer <token>
  → Verify JWT with JWT_SECRET
  → Return 401 if missing/invalid
```

**Password hashing** — `lib/database/service.ts` → `hashPassword()`:
```
salt = crypto.randomBytes(16).toString('hex')
hash = crypto.scryptSync(password, salt, 64).toString('hex')
stored = "${salt}:${hash}"
```

---

## 5. AI Ensemble System

The core differentiator of NexFounder — multiple models compete, a judge picks the winner.

### Generation flow (`lib/ai/ensemble.ts`)

```
User submits form
  → resolveGenerationConfig() → determines models based on mode:
      single   → 1 model
      dual     → 2 models (Gemini + Claude)
      multi    → 3 models (Gemini + Claude + GPT-4o Mini)
  → runGenerators() → Promise.allSettled() across all models in parallel
  → Each model responds with JSON matching the output schema
  → Invalid/failed models are skipped (logged as warnings)
  → Returns StartupGenerationBatch<T>

If mode has > 1 model:
  → UI shows StartupComparisonView with all options side-by-side
  → User clicks "Let AI Compare & Pick Best"
  → POST /api/ai/startup-judge
    → runJudge() → calls judgeModel with full options payload
    → Judge returns { winnerId, reason, advice, reviews[] }
    → Each review has: optionId, score (0–100), strength, risk
  → If judge response is inconclusive → throws INCONCLUSIVE_JUDGMENT
    → UI shows manual review framework + advice
    → No auto-selection of first option (this was the old bug, now fixed)
```

### Prompt system (`lib/ai/prompt-engineering/`)

- **`types.ts`** — `PromptTask`, `PromptMessage`, `PromptBundle`
- **`templates.ts`** — `buildTaskUserPrompt()` builds structured prompts with objective, input fields, JSON output contract
- **`registry.ts`** — maps `PromptTask` → system prompt + output schema → `PromptBundle`
- **`prompts.ts`** — facade that exports `buildStartupPromptBundle()`, `buildRoadmapPromptBundle()`, etc.

### Key AI schemas (`lib/ai/schemas.ts`)
- `StartupGenerationOutput` — name, one-liner, problem, solution, businessModel, mvpFeatures, revenuePotential
- `ValidationScoringOutput` — marketScore, scores, insights, recommendation
- `RoadmapGenerationOutput` — phases (phase, durationWeeks, goals, deliverables), keyRisks
- `MarketingStrategyOutput` — targetPersona, channels, campaigns, kpis
- `TechStackRecommendationOutput` — frontend, backend, database, hosting, rationale
- `ExecutionPlanOutput` — sprints (name, duration, tasks[]), risks, successMetrics

---

## 6. API Routes Reference

All routes return `ApiResponse<T>` shape: `{ success: true, data: T }` or `{ success: false, error: { code, message, details? } }`.

### AI Routes — all `POST`, all rate-limited 20 req/min/IP

| Route | Input Schema | Output Schema |
|---|---|---|
| `/api/ai/startup-generation` | `StartupGenerationInput` | `StartupGenerationBatch<StartupGenerationOutput>` |
| `/api/ai/startup-judge` | `{ options[], judgeModel, inputSummary }` | `JudgeVerdict` |
| `/api/ai/validation-scoring` | `ValidationScoringInput` | `ValidationScoringOutput` |
| `/api/ai/roadmap-generation` | `RoadmapGenerationInput` | `RoadmapGenerationOutput` |
| `/api/ai/marketing-strategy` | `MarketingStrategyInput` | `MarketingStrategyOutput` |
| `/api/ai/tech-stack-recommendation` | `TechStackRecommendationInput` | `TechStackRecommendationOutput` |
| `/api/ai/execution-plan` | `ExecutionPlanGenerationInput` | `ExecutionPlanOutput` |

### Auth Routes

| Route | Method | Description |
|---|---|---|
| `/api/auth/register` | `POST` | Create account, returns JWT |
| `/api/auth/login` | `POST` | Verify password, set cookie + return JWT |
| `/api/auth/logout` | `POST` | Clear `nf_session` cookie |

### Data Routes

| Route | Method | Auth | Description |
|---|---|---|---|
| `/api/settings` | `GET` | Bearer token | Get user settings |
| `/api/settings` | `PUT` | Bearer token | Update user settings |
| `/api/projects` | `GET` | Optional | List saved projects |
| `/api/projects` | `POST` | Optional | Save a project |
| `/api/history` | `GET` | Optional | List history entries |
| `/api/history` | `POST` | Optional | Add history entry |

---

## 7. Key Design Decisions

### Why `crypto.scryptSync` not bcrypt?
Avoids an extra native dependency. `scryptSync` is built into Node.js, memory-hard, and OWASP-compliant. The `salt:hash` format is self-contained in one DB column.

### Why `mssql` not Prisma/Drizzle?
Direct SQL gives full control over Azure SQL-specific features (NEWSEQUENTIALID, MERGE statements, triggers). No ORM migration footprint.

### Why OpenRouter not direct OpenAI/Anthropic?
Single API key for 300+ models. Built-in model fallback. Cheaper routing. The 3-key rotation in `client.ts` adds redundancy for rate limits.

### Why in-memory rate limiting?
Zero infrastructure dependency. Suitable for single-instance deployments (Vercel serverless). In multi-instance environments, swap for Redis with `ioredis` — just replace the `Map` in `rate-limit.ts`.

---

## 8. Running Locally

```bash
# Install dependencies
npm install

# Copy env file and fill in values
cp .env.example .env.local

# Start dev server (auto-restarts, port cleanup included)
npm run dev

# Production build test
npm run build
npm start
```

**Local DB setup (Windows):**
```bash
# Create local DB
sqlcmd -S "(localdb)\MSSQLLocalDB" -Q "CREATE DATABASE [Ai-startup-dev-pro]"

# Apply schema
sqlcmd -S "(localdb)\MSSQLLocalDB" -d "Ai-startup-dev-pro" -i database\sqlserver\schema.sql
```

---

## 9. Adding a New AI Module

1. Add input/output types to `lib/ai/schemas.ts`
2. Add a prompt definition in `lib/ai/prompt-engineering/registry.ts`
3. Add a bundle builder to `lib/ai/prompts.ts`
4. Add a service function to `lib/ai/service.ts`
5. Create `app/api/ai/your-module/route.ts` — copy an existing route as template
6. Add the UI component in `components/dashboard/`
7. Wire into `components/dashboard/main-dashboard-layout.tsx`

---

## 10. Environment Variables Cheatsheet

```bash
# Required
DATABASE_URL=Server=...
JWT_SECRET=<48+ random chars>
OPENROUTER_API_KEY=sk-or-v1-...
AI_PROVIDER=openrouter
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1
OPENROUTER_SITE_URL=https://your-domain.com
OPENROUTER_APP_NAME=NexFounder
GEMINI_MODEL=google/gemini-2.0-flash-001

# Optional — rotation keys
OPENROUTER_API_KEY_2=sk-or-v1-...
OPENROUTER_API_KEY_3=sk-or-v1-...
```
