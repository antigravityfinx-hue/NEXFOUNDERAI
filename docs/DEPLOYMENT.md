# NexFounder — Deployment Guide
> Covers Vercel (recommended) and Netlify. Read top to bottom before deploying.

---

## Prerequisites

| Requirement | Details |
|---|---|
| Node.js | 18.x or 20.x |
| Database | Azure SQL / SQL Server (managed) — **not** LocalDB |
| OpenRouter API Key | At least one `OPENROUTER_API_KEY` |
| JWT Secret | Minimum 48 random characters |

Generate a JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## Environment Variables (required for both platforms)

Copy `.env.example` to your deployment platform's environment settings:

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | Azure SQL connection string |
| `JWT_SECRET` | ✅ | Min 48-char random secret |
| `OPENROUTER_API_KEY` | ✅ | Primary OpenRouter key |
| `OPENROUTER_API_KEY_2` | Optional | Rotation key 2 |
| `OPENROUTER_API_KEY_3` | Optional | Rotation key 3 |
| `AI_PROVIDER` | ✅ | Set to `openrouter` |
| `OPENROUTER_BASE_URL` | ✅ | `https://openrouter.ai/api/v1` |
| `OPENROUTER_SITE_URL` | ✅ | Your deployed domain e.g. `https://nexfounder.app` |
| `OPENROUTER_APP_NAME` | ✅ | `NexFounder` |
| `GEMINI_MODEL` | ✅ | `google/gemini-2.0-flash-001` |
| `NODE_ENV` | ✅ | `production` |

**Azure SQL connection string format:**
```
Server=your-server.database.windows.net,1433;Database=nexfounder;User Id=your-user;Password=your-password;Encrypt=True;TrustServerCertificate=False;
```

---

## Option A — Vercel (Recommended)

Vercel has native Next.js 15 App Router support with zero configuration.

### Step 1 — Push to GitHub
```bash
git init
git add .
git commit -m "chore: initial commit"
git remote add origin https://github.com/YOUR_ORG/nexfounder.git
git push -u origin main
```

### Step 2 — Import Project on Vercel
1. Go to [vercel.com/new](https://vercel.com/new)
2. Click **Import Git Repository** → select your repo
3. Framework preset will auto-detect as **Next.js** ✅
4. Set **Root Directory** to `.` (project root)

### Step 3 — Set Environment Variables
In the Vercel dashboard → **Settings** → **Environment Variables**, add all variables from the table above.

> Vercel maps `@variable_name` references in `vercel.json` automatically — just add the matching env variable names directly.

### Step 4 — Deploy
Click **Deploy**. Vercel runs `npm run build` → `next start` automatically.

### Step 5 — Database Schema
Run the schema against your Azure SQL instance once before first use:
```bash
# From your local machine with Azure SQL credentials
sqlcmd -S your-server.database.windows.net -d nexfounder -U your-user -P your-password -i database/sqlserver/schema.sql
```

### Vercel-specific settings
- **Function timeout**: Already set to 60s in `vercel.json` for AI routes.
- **Region**: Set to `iad1` (US East) for lowest Azure SQL latency if your DB is in East US.
- **Node.js version**: Set to 20.x in **Settings → General → Node.js Version**.

---

## Option B — Netlify

Netlify requires an additional adapter for Next.js server-side features.

### Step 1 — Install Netlify adapter
```bash
npm install @netlify/plugin-nextjs
```

### Step 2 — Create `netlify.toml` in project root
```toml
[build]
  command = "npm run build"
  publish = ".next"

[[plugins]]
  package = "@netlify/plugin-nextjs"

[build.environment]
  NODE_VERSION = "20"

[[headers]]
  for = "/api/*"
  [headers.values]
    X-Frame-Options = "DENY"
    X-Content-Type-Options = "nosniff"
```

### Step 3 — Set Environment Variables
In Netlify dashboard → **Site configuration** → **Environment variables**, add all variables from the table above.

### Step 4 — Deploy
1. Go to [app.netlify.com](https://app.netlify.com)
2. Click **Add new site** → **Import an existing project**
3. Connect your GitHub repo
4. Build command: `npm run build`
5. Publish directory: `.next`
6. Click **Deploy site**

### Step 5 — Database Schema
Same as Vercel — run the SQL schema file manually once against your Azure SQL instance.

---

## Post-Deployment Checklist

- [ ] Visit `https://your-domain.com` — home page loads
- [ ] Visit `https://your-domain.com/login` — login page loads, no 500
- [ ] Register a new account → lands on `/dashboard`
- [ ] Generate a startup with any mode → result appears
- [ ] Check Azure SQL `dbo.users` has the new user row
- [ ] `GET /api/settings` with Bearer token → returns 200
- [ ] AI routes respond (may be slow on cold start — normal)

---

## Recommended Azure SQL Setup

1. **Create Azure SQL Database** (Basic tier works for dev, Standard S1 for production)
2. **Enable Firewall Rule** for your app's outbound IP (Vercel/Netlify provide static IPs on paid plans — or use Azure SQL firewall "Allow Azure services")
3. **Connection string** must use `Encrypt=True;TrustServerCertificate=False`
4. Run `database/sqlserver/schema.sql` once to create all tables

---

## Security Notes

- `JWT_SECRET` must never be committed to git — always set via platform env vars
- HTTP-only cookie `nf_session` is set on login; never stored in `localStorage`
- All AI routes are rate-limited at 20 req/min per IP
- SQL queries use parameterised inputs — no raw string interpolation

---

## Health Check Endpoint

NexFounder includes a runtime health endpoint:

- Path: /api/system/health
- Method: GET
- Success status: 200 (all checks pass)
- Degraded status: 503 (one or more checks failed)

Checks performed:

- Required environment variables (AI + auth + DB)
- SQL connectivity (SELECT 1)

Optional protection:

1. Set HEALTHCHECK_TOKEN in your platform environment variables.
2. Call endpoint with either header:
   - x-health-token: <token>
   - Authorization: Bearer <token>

If HEALTHCHECK_TOKEN is configured and token is missing/invalid, endpoint returns 401.
