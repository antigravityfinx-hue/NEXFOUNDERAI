# LaunchPilot AI

Production-ready Next.js 15 starter for a premium, dark luxury SaaS experience.

## Stack

- Next.js 15 (App Router)
- TypeScript (strict)
- Tailwind CSS
- shadcn/ui-compatible setup
- Framer Motion

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## Architecture

- `app/` - App Router entry and route-level layout
- `components/layout/` - reusable layout primitives (header, footer, section, container)
- `components/sections/` - composable landing page sections
- `components/ui/` - shadcn-style reusable UI components
- `components/providers/` - app-level providers
- `lib/` - shared utilities and typography setup

## Notes

- Theme variables and global styles are in `app/globals.css`.
- Tailwind design tokens map to CSS variables for scalability.
- Add new shadcn components with `npx shadcn@latest add <component>`.

## AI Integration

Environment variables are configured through `.env.local` (see `.env.example`).

- `AI_PROVIDER`: `openrouter` (default) or `google`
- `OPENROUTER_API_KEY`: required for OpenRouter provider
- `GEMINI_API_KEY`: required for Google provider
- `GEMINI_MODEL`: model identifier for selected provider

## SQL Server Persistence

LaunchPilot AI now includes SQL Server (LocalDB-compatible) persistence for saved startup projects and generation history.

- `DATABASE_URL`: SQL Server connection string used by server-side API routes

Recommended LocalDB format:

`DATABASE_URL="Driver={ODBC Driver 17 for SQL Server};Server=(localdb)\\MSSQLLocalDB;Database=Ai-startup-dev-pro;Trusted_Connection=Yes;TrustServerCertificate=Yes;"`

Auth-ready database structure:

- `lib/database/client.ts`: pooled SQL Server connection setup
- `lib/database/auth.ts`: request-level actor resolution shim for future auth integration
- `lib/database/service.ts`: reusable project/history database services
- `lib/database/schemas.ts`: request contracts and persistence record types
- `database/sqlserver/schema.sql`: table, index, trigger, and constraints setup

Persistence API routes:

- `GET /api/projects`: list saved startup projects
- `POST /api/projects`: save a generated startup project and create an initial history event
- `GET /api/history`: list stored project history
- `POST /api/history`: append a project history event

To provision the database, run the SQL in `database/sqlserver/schema.sql` against your SQL Server database before using dashboard persistence features.

Clean architecture structure:

- `lib/ai/client.ts`: provider-specific transport and auth
- `lib/ai/prompt-engineering/templates.ts`: reusable prompt templates
- `lib/ai/prompt-engineering/registry.ts`: centralized modular prompt registry
- `lib/ai/prompt-engineering/chain.ts`: prompt chaining context builder
- `lib/ai/prompts.ts`: public prompt bundle builders
- `lib/ai/service.ts`: reusable AI service orchestration
- `lib/ai/schemas.ts`: input/output contracts and validation schemas
- `lib/api/response.ts`: structured response envelopes

Centralized prompt modules:

- Startup Generator
- Roadmap Planner
- Validation Engine
- Tech Stack Recommender
- Marketing Strategist

API routes (POST):

- `/api/ai/startup-generation`
- `/api/ai/roadmap-generation`
- `/api/ai/validation-scoring`
- `/api/ai/marketing-strategy`

All endpoints return a structured response shape:

```json
{
	"success": true,
	"data": {},
	"meta": {
		"model": "google/gemini-2.0-flash-001",
		"provider": "openrouter",
		"latencyMs": 1234
	}
}
```

Error shape:

```json
{
	"success": false,
	"error": {
		"code": "INVALID_INPUT",
		"message": "Request payload validation failed.",
		"details": "..."
	}
}
```
