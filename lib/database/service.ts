import sql from "mssql";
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
import { getSqlPool, SqlClientError } from "@/lib/database/client";

type StartupProjectRow = {
  id: string;
  ownerId: string | null;
  name: string;
  oneLiner: string;
  audience: string;
  revenuePotential: "low" | "medium" | "high";
  profileSnapshot: string;
  startupSnapshot: string;
  createdAt: Date;
  updatedAt: Date;
};

type ProjectHistoryRow = {
  id: string;
  ownerId: string | null;
  projectId: string;
  projectName: string | null;
  eventType: CreateHistoryEntryRequest["eventType"];
  title: string;
  detail: string | null;
  payload: string | null;
  createdAt: Date;
};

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
  if (error instanceof DatabaseServiceError) {
    return error;
  }

  if (error instanceof SqlClientError) {
    return new DatabaseServiceError(error.message, "DATABASE_NOT_CONFIGURED");
  }

  if (error instanceof sql.RequestError) {
    const requestError = error as sql.RequestError & {
      code?: string;
      originalError?: { message?: string };
    };

    return new DatabaseServiceError(
      requestError.message,
      requestError.code || "DATABASE_ERROR",
      requestError.originalError?.message
    );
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

function toIsoDate(value: Date): string {
  return value.toISOString();
}

async function ensureDatabaseSchema(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const pool = await getSqlPool();
      const result = await pool.request().query<{ schemaReady: number }>(`
        SELECT CASE
          WHEN OBJECT_ID(N'dbo.users', N'U') IS NOT NULL
           AND OBJECT_ID(N'dbo.user_settings', N'U') IS NOT NULL
           AND OBJECT_ID(N'dbo.startup_projects', N'U') IS NOT NULL
           AND OBJECT_ID(N'dbo.project_history', N'U') IS NOT NULL
          THEN 1
          ELSE 0
        END AS schemaReady;
      `);

      if (result.recordset[0]?.schemaReady !== 1) {
        throw new DatabaseServiceError(
          "Database schema is missing. Run database/sqlserver/schema.sql before using persistence APIs.",
          "DATABASE_SCHEMA_MISSING"
        );
      }
    })().catch((error) => {
      schemaReadyPromise = null;
      throw error;
    });
  }

  await schemaReadyPromise;
}

function mapProjectRow(row: StartupProjectRow): SavedStartupProject {
  return {
    id: row.id,
    ownerId: row.ownerId,
    name: row.name,
    oneLiner: row.oneLiner,
    audience: row.audience,
    revenuePotential: row.revenuePotential,
    profile: parseJsonField(row.profileSnapshot, "profile_snapshot"),
    startup: parseJsonField(row.startupSnapshot, "startup_snapshot"),
    createdAt: toIsoDate(row.createdAt),
    updatedAt: toIsoDate(row.updatedAt),
  };
}

function mapHistoryRow(row: ProjectHistoryRow): ProjectHistoryEntry {
  return {
    id: row.id,
    ownerId: row.ownerId,
    projectId: row.projectId,
    projectName: row.projectName,
    eventType: row.eventType,
    title: row.title,
    detail: row.detail,
    payload: row.payload ? parseJsonField(row.payload, "payload") : {},
    createdAt: toIsoDate(row.createdAt),
  };
}

export async function listStartupProjects(options: ListOptions = {}): Promise<SavedStartupProject[]> {
  try {
    await ensureDatabaseSchema();
    const pool = await getSqlPool();
    const request = pool.request();
    request.input("limit", sql.Int, options.limit ?? 12);

    if (options.ownerId) {
      request.input("ownerId", sql.UniqueIdentifier, options.ownerId);
    }

    const ownerClause = options.ownerId ? "owner_id = @ownerId" : "owner_id IS NULL";

    const result = await request.query<StartupProjectRow>(`
      SELECT
        id,
        owner_id AS ownerId,
        name,
        one_liner AS oneLiner,
        audience,
        revenue_potential AS revenuePotential,
        profile_snapshot AS profileSnapshot,
        startup_snapshot AS startupSnapshot,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM startup_projects
      WHERE ${ownerClause}
      ORDER BY created_at DESC
      OFFSET 0 ROWS FETCH NEXT @limit ROWS ONLY;
    `);

    return result.recordset.map(mapProjectRow);
  } catch (error) {
    throw toDatabaseError(error);
  }
}

export async function listProjectHistory(options: ListOptions = {}): Promise<ProjectHistoryEntry[]> {
  try {
    await ensureDatabaseSchema();
    const pool = await getSqlPool();
    const request = pool.request();
    request.input("limit", sql.Int, options.limit ?? 20);

    if (options.ownerId) {
      request.input("ownerId", sql.UniqueIdentifier, options.ownerId);
    }

    const ownerClause = options.ownerId ? "owner_id = @ownerId" : "owner_id IS NULL";

    const result = await request.query<ProjectHistoryRow>(`
      SELECT
        id,
        owner_id AS ownerId,
        project_id AS projectId,
        project_name AS projectName,
        event_type AS eventType,
        title,
        detail,
        payload,
        created_at AS createdAt
      FROM project_history
      WHERE ${ownerClause}
      ORDER BY created_at DESC
      OFFSET 0 ROWS FETCH NEXT @limit ROWS ONLY;
    `);

    return result.recordset.map(mapHistoryRow);
  } catch (error) {
    throw toDatabaseError(error);
  }
}

export async function saveStartupProject(input: SaveProjectRequest, ownerId?: string | null): Promise<SavedStartupProject> {
  try {
    await ensureDatabaseSchema();
    const pool = await getSqlPool();
    const request = pool.request();
    request.input("ownerId", sql.UniqueIdentifier, ownerId ?? null);
    request.input("name", sql.NVarChar(220), input.startup.startupName);
    request.input("oneLiner", sql.NVarChar(sql.MAX), input.startup.oneLiner);
    request.input("audience", sql.NVarChar(250), input.profile.audience);
    request.input("revenuePotential", sql.NVarChar(20), input.startup.revenuePotential);
    request.input("profileSnapshot", sql.NVarChar(sql.MAX), JSON.stringify(input.profile));
    request.input("startupSnapshot", sql.NVarChar(sql.MAX), JSON.stringify(input.startup));

    const result = await request.query<StartupProjectRow>(`
      INSERT INTO startup_projects (
        owner_id,
        name,
        one_liner,
        audience,
        revenue_potential,
        profile_snapshot,
        startup_snapshot
      )
      OUTPUT
        inserted.id,
        inserted.owner_id AS ownerId,
        inserted.name,
        inserted.one_liner AS oneLiner,
        inserted.audience,
        inserted.revenue_potential AS revenuePotential,
        inserted.profile_snapshot AS profileSnapshot,
        inserted.startup_snapshot AS startupSnapshot,
        inserted.created_at AS createdAt,
        inserted.updated_at AS updatedAt
      VALUES (@ownerId, @name, @oneLiner, @audience, @revenuePotential, @profileSnapshot, @startupSnapshot);
    `);

    return mapProjectRow(result.recordset[0]);
  } catch (error) {
    throw toDatabaseError(error);
  }
}

export async function recordProjectHistory(input: CreateHistoryEntryRequest, ownerId?: string | null): Promise<ProjectHistoryEntry> {
  try {
    await ensureDatabaseSchema();
    const pool = await getSqlPool();
    const request = pool.request();
    request.input("ownerId", sql.UniqueIdentifier, ownerId ?? null);
    request.input("projectId", sql.UniqueIdentifier, input.projectId);
    request.input("projectName", sql.NVarChar(220), input.projectName ?? null);
    request.input("eventType", sql.NVarChar(64), input.eventType);
    request.input("title", sql.NVarChar(220), input.title);
    request.input("detail", sql.NVarChar(sql.MAX), input.detail ?? null);
    request.input("payload", sql.NVarChar(sql.MAX), JSON.stringify(input.payload ?? {}));

    const result = await request.query<ProjectHistoryRow>(`
      INSERT INTO project_history (
        project_id,
        owner_id,
        project_name,
        event_type,
        title,
        detail,
        payload
      )
      OUTPUT
        inserted.id,
        inserted.owner_id AS ownerId,
        inserted.project_id AS projectId,
        inserted.project_name AS projectName,
        inserted.event_type AS eventType,
        inserted.title,
        inserted.detail,
        inserted.payload,
        inserted.created_at AS createdAt
      VALUES (@projectId, @ownerId, @projectName, @eventType, @title, @detail, @payload);
    `);

    return mapHistoryRow(result.recordset[0]);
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
        detail: `${project.name} saved to the LaunchPilot workspace.`,
        payload: {
          audience: input.profile.audience,
          revenuePotential: input.startup.revenuePotential,
        },
      },
      ownerId
    );

    return { project, historyEntry };
  } catch (error) {
    throw toDatabaseError(error);
  }
}

// ── Password Hashing ──────────────────────────────────────────────────────────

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

// ── Auth Service ──────────────────────────────────────────────────────────────

type UserRow = {
  id: string;
  email: string;
  displayName: string | null;
  passwordHash: string;
  role: "user" | "admin";
  createdAt: Date;
  lastLoginAt: Date | null;
};

function mapUserRow(row: UserRow): AuthUser {
  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    role: row.role,
    createdAt: toIsoDate(row.createdAt),
    lastLoginAt: row.lastLoginAt ? toIsoDate(row.lastLoginAt) : null,
  };
}

export async function registerUser(input: RegisterRequest): Promise<AuthUser> {
  try {
    await ensureDatabaseSchema();
    const pool = await getSqlPool();

    // Check for existing email
    const existing = await pool.request()
      .input("email", sql.NVarChar(320), input.email.toLowerCase())
      .query<{ cnt: number }>("SELECT COUNT(1) AS cnt FROM dbo.users WHERE email = @email;");

    if ((existing.recordset[0]?.cnt ?? 0) > 0) {
      throw new DatabaseServiceError("An account with this email already exists.", "EMAIL_TAKEN");
    }

    const passwordHash = hashPassword(input.password);
    const request = pool.request();
    request.input("email", sql.NVarChar(320), input.email.toLowerCase());
    request.input("displayName", sql.NVarChar(120), input.displayName ?? null);
    request.input("passwordHash", sql.NVarChar(sql.MAX), passwordHash);

    const result = await request.query<UserRow>(`
      INSERT INTO dbo.users (email, display_name, password_hash)
      OUTPUT
        inserted.id,
        inserted.email,
        inserted.display_name   AS displayName,
        inserted.password_hash  AS passwordHash,
        inserted.role,
        inserted.created_at     AS createdAt,
        inserted.last_login_at  AS lastLoginAt
      VALUES (@email, @displayName, @passwordHash);
    `);

    const user = result.recordset[0];
    if (!user) throw new DatabaseServiceError("User creation failed.", "DATABASE_ERROR");

    // Seed default settings row
    await pool.request()
      .input("userId", sql.UniqueIdentifier, user.id)
      .query("INSERT INTO dbo.user_settings (user_id) VALUES (@userId);");

    return mapUserRow(user);
  } catch (error) {
    throw toDatabaseError(error);
  }
}

export async function loginUser(input: LoginRequest): Promise<AuthUser> {
  try {
    await ensureDatabaseSchema();
    const pool = await getSqlPool();

    const result = await pool.request()
      .input("email", sql.NVarChar(320), input.email.toLowerCase())
      .query<UserRow>(`
        SELECT
          id,
          email,
          display_name  AS displayName,
          password_hash AS passwordHash,
          role,
          created_at    AS createdAt,
          last_login_at AS lastLoginAt
        FROM dbo.users
        WHERE email = @email;
      `);

    const row = result.recordset[0];
    if (!row || !verifyPassword(input.password, row.passwordHash)) {
      throw new DatabaseServiceError("Invalid email or password.", "INVALID_CREDENTIALS");
    }

    // Update last_login_at
    await pool.request()
      .input("id", sql.UniqueIdentifier, row.id)
      .query("UPDATE dbo.users SET last_login_at = SYSUTCDATETIME() WHERE id = @id;");

    return mapUserRow(row);
  } catch (error) {
    throw toDatabaseError(error);
  }
}

// ── Settings Service ──────────────────────────────────────────────────────────

type SettingsRow = {
  autoTechStack: boolean;
  cacheInsights: boolean;
  leanRecommendations: boolean;
  ensembleMode: boolean;
  darkAnimations: boolean;
  autoSaveHistory: boolean;
};

export async function getUserSettings(userId: string): Promise<UserSettings> {
  try {
    await ensureDatabaseSchema();
    const pool = await getSqlPool();

    const result = await pool.request()
      .input("userId", sql.UniqueIdentifier, userId)
      .query<SettingsRow>(`
        SELECT
          auto_tech_stack       AS autoTechStack,
          cache_insights        AS cacheInsights,
          lean_recommendations  AS leanRecommendations,
          ensemble_mode         AS ensembleMode,
          dark_animations       AS darkAnimations,
          auto_save_history     AS autoSaveHistory
        FROM dbo.user_settings
        WHERE user_id = @userId;
      `);

    const row = result.recordset[0];
    if (!row) {
      // Seed defaults if missing (race condition guard)
      await pool.request()
        .input("userId", sql.UniqueIdentifier, userId)
        .query("IF NOT EXISTS (SELECT 1 FROM dbo.user_settings WHERE user_id = @userId) INSERT INTO dbo.user_settings (user_id) VALUES (@userId);");
      return { autoTechStack: true, cacheInsights: true, leanRecommendations: false, ensembleMode: true, darkAnimations: true, autoSaveHistory: true };
    }

    return {
      autoTechStack: row.autoTechStack,
      cacheInsights: row.cacheInsights,
      leanRecommendations: row.leanRecommendations,
      ensembleMode: row.ensembleMode,
      darkAnimations: row.darkAnimations,
      autoSaveHistory: row.autoSaveHistory,
    };
  } catch (error) {
    throw toDatabaseError(error);
  }
}

export async function upsertUserSettings(userId: string, settings: UserSettings): Promise<UserSettings> {
  try {
    await ensureDatabaseSchema();
    const pool = await getSqlPool();
    const req = pool.request();
    req.input("userId", sql.UniqueIdentifier, userId);
    req.input("autoTechStack", sql.Bit, settings.autoTechStack ? 1 : 0);
    req.input("cacheInsights", sql.Bit, settings.cacheInsights ? 1 : 0);
    req.input("leanRecommendations", sql.Bit, settings.leanRecommendations ? 1 : 0);
    req.input("ensembleMode", sql.Bit, settings.ensembleMode ? 1 : 0);
    req.input("darkAnimations", sql.Bit, settings.darkAnimations ? 1 : 0);
    req.input("autoSaveHistory", sql.Bit, settings.autoSaveHistory ? 1 : 0);

    await req.query(`
      MERGE dbo.user_settings AS target
      USING (SELECT @userId AS user_id) AS source ON target.user_id = source.user_id
      WHEN MATCHED THEN
        UPDATE SET
          auto_tech_stack      = @autoTechStack,
          cache_insights       = @cacheInsights,
          lean_recommendations = @leanRecommendations,
          ensemble_mode        = @ensembleMode,
          dark_animations      = @darkAnimations,
          auto_save_history    = @autoSaveHistory
      WHEN NOT MATCHED THEN
        INSERT (user_id, auto_tech_stack, cache_insights, lean_recommendations, ensemble_mode, dark_animations, auto_save_history)
        VALUES (@userId, @autoTechStack, @cacheInsights, @leanRecommendations, @ensembleMode, @darkAnimations, @autoSaveHistory);
    `);

    return settings;
  } catch (error) {
    throw toDatabaseError(error);
  }
}