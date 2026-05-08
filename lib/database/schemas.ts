import { z } from "zod";

const experienceLevelSchema = z.enum(["Beginner", "Intermediate", "Advanced"]);
const revenuePotentialSchema = z.enum(["low", "medium", "high"]);
const historyEventTypeSchema = z.enum([
  "startup-generated",
  "roadmap-generated",
  "validation-generated",
  "marketing-generated",
  "tech-stack-generated",
  "execution-plan-generated",
  "project-saved",
]);

export const startupProfileSnapshotSchema = z.object({
  interests: z.string().min(2),
  skills: z.string().min(2),
  audience: z.string().min(2),
  budget: z.number().positive(),
  experienceLevel: experienceLevelSchema,
});

export const startupResultSnapshotSchema = z.object({
  startupName: z.string().min(2),
  oneLiner: z.string().min(2),
  problem: z.string().min(2),
  solution: z.string().min(2),
  businessModel: z.string().min(2),
  mvpFeatures: z.array(z.string().min(1)).min(1),
  revenuePotential: revenuePotentialSchema,
});

export const saveProjectRequestSchema = z.object({
  startup: startupResultSnapshotSchema,
  profile: startupProfileSnapshotSchema,
});

export const createHistoryEntrySchema = z.object({
  projectId: z.string().uuid(),
  projectName: z.string().min(2).optional(),
  eventType: historyEventTypeSchema,
  title: z.string().min(2),
  detail: z.string().min(2).optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
});

export type StartupProfileSnapshot = z.infer<typeof startupProfileSnapshotSchema>;
export type StartupResultSnapshot = z.infer<typeof startupResultSnapshotSchema>;
export type SaveProjectRequest = z.infer<typeof saveProjectRequestSchema>;
export type HistoryEventType = z.infer<typeof historyEventTypeSchema>;
export type CreateHistoryEntryRequest = z.infer<typeof createHistoryEntrySchema>;

export type SavedStartupProject = {
  id: string;
  ownerId: string | null;
  name: string;
  oneLiner: string;
  audience: string;
  revenuePotential: "low" | "medium" | "high";
  profile: StartupProfileSnapshot;
  startup: StartupResultSnapshot;
  createdAt: string;
  updatedAt: string;
};

export type ProjectHistoryEntry = {
  id: string;
  ownerId: string | null;
  projectId: string;
  projectName: string | null;
  eventType: HistoryEventType;
  title: string;
  detail: string | null;
  payload: Record<string, unknown>;
  createdAt: string;
};

export type CreateProjectResponse = {
  project: SavedStartupProject;
  historyEntry: ProjectHistoryEntry;
};

// ── Auth ──────────────────────────────────────────────────────────────────────

export const registerRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  displayName: z.string().min(2).max(120).optional(),
});

export const loginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export type RegisterRequest = z.infer<typeof registerRequestSchema>;
export type LoginRequest = z.infer<typeof loginRequestSchema>;

export type AuthUser = {
  id: string;
  email: string;
  displayName: string | null;
  role: "user" | "admin";
  createdAt: string;
  lastLoginAt: string | null;
};

export type AuthResponse = {
  user: AuthUser;
  token: string;
};

// ── User Settings ─────────────────────────────────────────────────────────────

export const userSettingsSchema = z.object({
  autoTechStack: z.boolean(),
  cacheInsights: z.boolean(),
  leanRecommendations: z.boolean(),
  ensembleMode: z.boolean(),
  darkAnimations: z.boolean(),
  autoSaveHistory: z.boolean(),
});

export type UserSettings = z.infer<typeof userSettingsSchema>;

export const defaultUserSettings: UserSettings = {
  autoTechStack: true,
  cacheInsights: true,
  leanRecommendations: false,
  ensembleMode: true,
  darkAnimations: true,
  autoSaveHistory: true,
};