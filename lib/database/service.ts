import crypto from "crypto";

import type {
  AuthUser,
  CreateHistoryEntryRequest,
  CreateProjectResponse,
  LoginRequest,
  ProjectHistoryEntry,
  RegisterRequest,
  SaveProjectRequest,
  SavedStartupProject,
  UserSettings,
} from "@/lib/database/schemas";
import { getSql, SqlClientError, type Row } from "@/lib/database/client";

type ListOptions = {
  ownerId?: string | null;
  limit?: number;
};

let schemaReadyPromise: Promise<void> | null = null;

export class DatabaseServiceError extends Error {
  code: string;
  details?: string;

  constructor(message: string, code = "DATABASE_ERROR", details?: string) {
    super(message);
    this.name = "DatabaseServiceError";
    this.code = code;
    this.details = details;
  }
}

function toDatabaseError(error: unknown): DatabaseServiceError {
  if (error instanceof DatabaseServiceError) return error;
  if (error instanceof SqlClientError) {
    return new DatabaseServiceError(error.message, "DATABASE_NOT_CONFIGURED");
  }
  if (error instanceof Error) {
    return new DatabaseServiceError(error.message, "DATABASE_ERROR");
  }
  return new DatabaseServiceError("Unknown database service error.", "DATABASE_ERROR");
}

function parseJsonField<T>(value: string, fieldName: string): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    throw new DatabaseServiceError(`Failed to parse ${fieldName} JSON from database.`, "INVALID_DATA");
  }
}

function toIsoDate(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

async function ensureDatabaseSchema(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const sql = getSql();
      await sql`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`;
      await sql`
        CREATE TABLE IF NOT EXISTS users (
          id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          email         VARCHAR(320) NOT NULL UNIQUE,
          display_name  VARCHAR(120),
          password_hash TEXT NOT NULL,
          role          VARCHAR(20) NOT NULL DEFAULT 'user',
          created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          last_login_at TIMESTAMPTZ
        )`;
      await sql`
        CREATE TABLE IF NOT EXISTS user_settings (
          user_id              UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          auto_tech_stack      BOOLEAN NOT NULL DEFAULT TRUE,
          cache_insights       BOOLEAN NOT NULL DEFAULT TRUE,
          lean_recommendations BOOLEAN NOT NULL DEFAULT FALSE,
          ensemble_mode        BOOLEAN NOT NULL DEFAULT TRUE,
          dark_animations      BOOLEAN NOT NULL DEFAULT TRUE,
          auto_save_history    BOOLEAN NOT NULL DEFAULT TRUE,
          updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )`;
      await sql`
        CREATE TABLE IF NOT EXISTS startup_projects (
          id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          owner_id          UUID REFERENCES users(id) ON DELETE SET NULL,
          name              VARCHAR(220) NOT NULL,
          one_liner         TEXT NOT NULL,
          audience          VARCHAR(250) NOT NULL,
          revenue_potential VARCHAR(20) NOT NULL,
          profile_snapshot  TEXT NOT NULL,
          startup_snapshot  TEXT NOT NULL,
          created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )`;
      await sql`
        CREATE TABLE IF NOT EXISTS project_history (
          id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          project_id   UUID NOT NULL,
          owner_id     UUID REFERENCES users(id) ON DELETE SET NULL,
          project_name VARCHAR(220),
          event_type   VARCHAR(64) NOT NULL,
          title        VARCHAR(220) NOT NULL,
          detail       TEXT,
          payload      TEXT,
          created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )`;
    })().catch((error) => {
      schemaReadyPromise = null;
      throw error;
    });
  }
  await schemaReadyPromise;
}

// ── Row mappers ───────────────────────────────────────────────────────────────

function mapProjectRow(row: Record<string, unknown>): SavedStartupProject {
  return {
    id: String(row.id),
    ownerId: row.owner_id ? String(row.owner_id) : null,
    name: String(row.name),
    oneLiner: String(row.one_liner),
    audience: String(row.audience),
    revenuePotential: String(row.revenue_potential) as "low" | "medium" | "high",
    profile: parseJsonField(String(row.profile_snapshot), "profile_snapshot"),
    startup: parseJsonField(String(row.startup_snapshot), "startup_snapshot"),
    createdAt: toIsoDate(row.created_at as string),
    updatedAt: toIsoDate(row.updated_at as string),
  };
}

function mapHistoryRow(row: Record<string, unknown>): ProjectHistoryEntry {
  return {
    id: String(row.id),
    ownerId: row.owner_id ? String(row.owner_id) : null,
    projectId: String(row.project_id),
    projectName: row.project_name ? String(row.project_name) : null,
    eventType: String(row.event_type) as CreateHistoryEntryRequest["eventType"],
    title: String(row.title),
    detail: row.detail ? String(row.detail) : null,
    payload: row.payload ? parseJsonField(String(row.payload), "payload") : {},
    createdAt: toIsoDate(row.created_at as string),
  };
}

function mapUserRow(row: Record<string, unknown>): AuthUser {
  return {
    id: String(row.id),
    email: String(row.email),
    displayName: row.display_name ? String(row.display_name) : null,
    role: String(row.role) as "user" | "admin",
    createdAt: toIsoDate(row.created_at as string),
    lastLoginAt: row.last_login_at ? toIsoDate(row.last_login_at as string) : null,
  };
}

// ── Projects ──────────────────────────────────────────────────────────────────

export async function listStartupProjects(options: ListOptions = {}): Promise<SavedStartupProject[]> {
  try {
    await ensureDatabaseSchema();
    const sql = getSql();
    const limit = options.limit ?? 12;
    const rows = options.ownerId
      ? await sql`
          SELECT id, owner_id, name, one_liner, audience, revenue_potential, profile_snapshot, startup_snapshot, created_at, updated_at
          FROM startup_projects WHERE owner_id = ${options.ownerId}
          ORDER BY created_at DESC LIMIT ${limit}`
      : await sql`
          SELECT id, owner_id, name, one_liner, audience, revenue_potential, profile_snapshot, startup_snapshot, created_at, updated_at
          FROM startup_projects WHERE owner_id IS NULL
          ORDER BY created_at DESC LIMIT ${limit}`;
    return rows.map((r) => mapProjectRow(r));
  } catch (error) {
    throw toDatabaseError(error);
  }
}

export async function saveStartupProject(input: SaveProjectRequest, ownerId?: string | null): Promise<SavedStartupProject> {
  try {
    await ensureDatabaseSchema();
    const sql = getSql();
    const rows = await sql`
      INSERT INTO startup_projects (owner_id, name, one_liner, audience, revenue_potential, profile_snapshot, startup_snapshot)
      VALUES (${ownerId ?? null}, ${input.startup.startupName}, ${input.startup.oneLiner}, ${input.profile.audience},
              ${input.startup.revenuePotential}, ${JSON.stringify(input.profile)}, ${JSON.stringify(input.startup)})
      RETURNING *`;
    return mapProjectRow(rows[0]);
  } catch (error) {
    throw toDatabaseError(error);
  }
}

// ── History ───────────────────────────────────────────────────────────────────

export async function listProjectHistory(options: ListOptions = {}): Promise<ProjectHistoryEntry[]> {
  try {
    await ensureDatabaseSchema();
    const sql = getSql();
    const limit = options.limit ?? 20;
    const rows = options.ownerId
      ? await sql`
          SELECT id, owner_id, project_id, project_name, event_type, title, detail, payload, created_at
          FROM project_history WHERE owner_id = ${options.ownerId}
          ORDER BY created_at DESC LIMIT ${limit}`
      : await sql`
          SELECT id, owner_id, project_id, project_name, event_type, title, detail, payload, created_at
          FROM project_history WHERE owner_id IS NULL
          ORDER BY created_at DESC LIMIT ${limit}`;
    return rows.map((r) => mapHistoryRow(r));
  } catch (error) {
    throw toDatabaseError(error);
  }
}

export async function recordProjectHistory(input: CreateHistoryEntryRequest, ownerId?: string | null): Promise<ProjectHistoryEntry> {
  try {
    await ensureDatabaseSchema();
    const sql = getSql();
    const rows = await sql`
      INSERT INTO project_history (project_id, owner_id, project_name, event_type, title, detail, payload)
      VALUES (${input.projectId}, ${ownerId ?? null}, ${input.projectName ?? null}, ${input.eventType},
              ${input.title}, ${input.detail ?? null}, ${JSON.stringify(input.payload ?? {})})
      RETURNING *`;
    return mapHistoryRow(rows[0]);
  } catch (error) {
    throw toDatabaseError(error);
  }
}

export async function createStartupProject(input: SaveProjectRequest, ownerId?: string | null): Promise<CreateProjectResponse> {
  try {
    const project = await saveStartupProject(input, ownerId);
    const historyEntry = await recordProjectHistory(
      {
        projectId: project.id,
        projectName: project.name,
        eventType: "startup-generated",
        title: "Startup generated",
        detail: `${project.name} saved to the NexFounder workspace.`,
        payload: { audience: input.profile.audience, revenuePotential: input.startup.revenuePotential },
      },
      ownerId
    );
    return { project, historyEntry };
  } catch (error) {
    throw toDatabaseError(error);
  }
}

// ── Password ──────────────────────────────────────────────────────────────────

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(derived, "hex"));
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export async function registerUser(input: RegisterRequest): Promise<AuthUser> {
  try {
    await ensureDatabaseSchema();
    const sql = getSql();

    const existing = await sql`SELECT EXISTS(SELECT 1 FROM users WHERE email = ${input.email.toLowerCase()}) AS "exists"`;
    if (existing[0]?.exists) {
      throw new DatabaseServiceError("An account with this email already exists.", "EMAIL_TAKEN");
    }

    const passwordHash = hashPassword(input.password);
    const rows = await sql`
      INSERT INTO users (email, display_name, password_hash)
      VALUES (${input.email.toLowerCase()}, ${input.displayName ?? null}, ${passwordHash})
      RETURNING *`;
    const user = rows[0];
    if (!user) throw new DatabaseServiceError("User creation failed.", "DATABASE_ERROR");

    await sql`INSERT INTO user_settings (user_id) VALUES (${String(user.id)}) ON CONFLICT DO NOTHING`;

    return mapUserRow(user);
  } catch (error) {
    throw toDatabaseError(error);
  }
}

export async function loginUser(input: LoginRequest): Promise<AuthUser> {
  try {
    await ensureDatabaseSchema();
    const sql = getSql();

    const rows = await sql`SELECT * FROM users WHERE email = ${input.email.toLowerCase()}`;
    const row = rows[0];
    if (!row || !verifyPassword(input.password, String(row.password_hash))) {
      throw new DatabaseServiceError("Invalid email or password.", "INVALID_CREDENTIALS");
    }

    await sql`UPDATE users SET last_login_at = NOW() WHERE id = ${String(row.id)}`;
    return mapUserRow(row);
  } catch (error) {
    throw toDatabaseError(error);
  }
}

// ── Settings ──────────────────────────────────────────────────────────────────

export async function getUserSettings(userId: string): Promise<UserSettings> {
  try {
    await ensureDatabaseSchema();
    const sql = getSql();

    const rows = await sql`
      SELECT auto_tech_stack, cache_insights, lean_recommendations, ensemble_mode, dark_animations, auto_save_history
      FROM user_settings WHERE user_id = ${userId}`;
    const row = rows[0];
    if (!row) {
      await sql`INSERT INTO user_settings (user_id) VALUES (${userId}) ON CONFLICT DO NOTHING`;
      return { autoTechStack: true, cacheInsights: true, leanRecommendations: false, ensembleMode: true, darkAnimations: true, autoSaveHistory: true };
    }

    return {
      autoTechStack: Boolean(row.auto_tech_stack),
      cacheInsights: Boolean(row.cache_insights),
      leanRecommendations: Boolean(row.lean_recommendations),
      ensembleMode: Boolean(row.ensemble_mode),
      darkAnimations: Boolean(row.dark_animations),
      autoSaveHistory: Boolean(row.auto_save_history),
    };
  } catch (error) {
    throw toDatabaseError(error);
  }
}

export async function upsertUserSettings(userId: string, settings: UserSettings): Promise<UserSettings> {
  try {
    await ensureDatabaseSchema();
    const sql = getSql();

    await sql`
      INSERT INTO user_settings (user_id, auto_tech_stack, cache_insights, lean_recommendations, ensemble_mode, dark_animations, auto_save_history)
      VALUES (${userId}, ${settings.autoTechStack}, ${settings.cacheInsights}, ${settings.leanRecommendations},
              ${settings.ensembleMode}, ${settings.darkAnimations}, ${settings.autoSaveHistory})
      ON CONFLICT (user_id) DO UPDATE SET
        auto_tech_stack      = EXCLUDED.auto_tech_stack,
        cache_insights       = EXCLUDED.cache_insights,
        lean_recommendations = EXCLUDED.lean_recommendations,
        ensemble_mode        = EXCLUDED.ensemble_mode,
        dark_animations      = EXCLUDED.dark_animations,
        auto_save_history    = EXCLUDED.auto_save_history,
        updated_at           = NOW()`;

    return settings;
  } catch (error) {
    throw toDatabaseError(error);
  }
}


