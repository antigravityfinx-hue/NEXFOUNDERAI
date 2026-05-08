/**
 * Client-side localStorage fallback store.
 * Used when the SQL Server API routes are unavailable (e.g. local dev without TCP SQL Server).
 * Data is keyed per-app so it doesn't conflict with other local projects.
 */

import type {
  CreateProjectResponse,
  ProjectHistoryEntry,
  SaveProjectRequest,
  SavedStartupProject,
} from "@/lib/database/schemas";

const PROJECTS_KEY = "nf:saved_projects";
const HISTORY_KEY = "nf:project_history";

function generateId(): string {
  // Produce a UUID-ish string compatible with the history schema's uuid validator
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => {
    const n = parseInt(c, 10);
    return (n ^ (crypto.getRandomValues(new Uint8Array(1))[0]! & (15 >> (n / 4)))).toString(16);
  });
}

function readJson<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    return JSON.parse(raw) as T[];
  } catch {
    return [];
  }
}

function writeJson<T>(key: string, data: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // Storage quota exceeded — silently ignore
  }
}

// ── Projects ─────────────────────────────────────────────────────────────────

export function localGetProjects(limit = 12): SavedStartupProject[] {
  return readJson<SavedStartupProject>(PROJECTS_KEY).slice(0, limit);
}

export function localSaveProject(request: SaveProjectRequest): CreateProjectResponse {
  const now = new Date().toISOString();
  const projectId = generateId();
  const historyId = generateId();

  const project: SavedStartupProject = {
    id: projectId,
    ownerId: null,
    name: request.startup.startupName,
    oneLiner: request.startup.oneLiner,
    audience: request.profile.audience,
    revenuePotential: request.startup.revenuePotential,
    profile: request.profile,
    startup: request.startup,
    createdAt: now,
    updatedAt: now,
  };

  const historyEntry: ProjectHistoryEntry = {
    id: historyId,
    ownerId: null,
    projectId,
    projectName: request.startup.startupName,
    eventType: "startup-generated",
    title: "Startup generated",
    detail: `${request.startup.startupName} saved to local workspace.`,
    payload: {},
    createdAt: now,
  };

  const projects = readJson<SavedStartupProject>(PROJECTS_KEY);
  writeJson(PROJECTS_KEY, [project, ...projects]);

  const history = readJson<ProjectHistoryEntry>(HISTORY_KEY);
  writeJson(HISTORY_KEY, [historyEntry, ...history]);

  return { project, historyEntry };
}

// ── History ───────────────────────────────────────────────────────────────────

export function localGetHistory(limit = 20): ProjectHistoryEntry[] {
  return readJson<ProjectHistoryEntry>(HISTORY_KEY).slice(0, limit);
}

export function localSaveHistory(
  data: Omit<ProjectHistoryEntry, "id" | "createdAt">
): ProjectHistoryEntry {
  const entry: ProjectHistoryEntry = {
    ...data,
    id: generateId(),
    createdAt: new Date().toISOString(),
  };
  const history = readJson<ProjectHistoryEntry>(HISTORY_KEY);
  writeJson(HISTORY_KEY, [entry, ...history]);
  return entry;
}
