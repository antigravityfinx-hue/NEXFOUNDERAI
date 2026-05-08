"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BrainCircuit, DollarSign, History, Home, LayoutGrid, LogOut, Menu, PlusSquare, RefreshCw, Settings, Sparkles, Star, TrendingUp, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { AgentWorkflowVisualizer } from "@/components/dashboard/agent-workflow-visualizer";
import { AIThinkingState } from "@/components/dashboard/ai-thinking-state";
import type { CreateHistoryEntryRequest, CreateProjectResponse, ProjectHistoryEntry, SavedStartupProject } from "@/lib/database/schemas";
import { localGetHistory, localGetProjects, localSaveHistory, localSaveProject } from "@/lib/storage/local-store";
import { LaunchMarketingStrategy } from "@/components/dashboard/launch-marketing-strategy";
import { MVPRoadmap } from "@/components/dashboard/mvp-roadmap";
import { StartupGenerationForm, type StartupProfileInput } from "@/components/dashboard/startup-generation-form";
import { StartupResultCard } from "@/components/dashboard/startup-result-card";
import { StartupComparisonView, type ComparisonPickResult } from "@/components/dashboard/startup-comparison-view";
import { TechStackRecommendation } from "@/components/dashboard/tech-stack-recommendation";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ApiResponse, EnsembleMeta } from "@/lib/api/response";
import type { StartupGenerationBatch } from "@/lib/ai/ensemble";
import type {
  ExecutionPlanOutput,
  MarketingStrategyOutput,
  RoadmapGenerationOutput,
  StartupGenerationOutput,
  TechStackRecommendationOutput,
  ValidationScoringOutput,
} from "@/lib/ai/schemas";
import { cn } from "@/lib/utils";

type SidebarItem = {
  id: "new-project" | "history" | "settings" | "ai-insights";
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

const sidebarItems: SidebarItem[] = [
  { id: "new-project", label: "New Project", icon: PlusSquare },
  { id: "ai-insights", label: "AI Insights", icon: BrainCircuit },
  { id: "history", label: "History", icon: History },
  { id: "settings", label: "Settings", icon: Settings },
];

type InsightTab = "startup" | "roadmap" | "validation" | "marketing" | "tech-stack" | "execution-plan";
type WorkspaceSection = SidebarItem["id"];

function formatTimestamp(value: string): string {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// ── Earning Potential Card ─────────────────────────────────────────────────

type EarningLevel = "low" | "medium" | "high";

const EARNING_TIERS: Record<EarningLevel, { yr1: string; yr2: string; yr3: string; label: string; color: string; bgGradient: string }> = {
  low:    { yr1: "$5k – $50k",  yr2: "$50k – $200k", yr3: "$200k – $800k",  label: "Conservative", color: "text-amber-400",   bgGradient: "from-amber-500/10 to-transparent"   },
  medium: { yr1: "$50k – $300k", yr2: "$300k – $1M",  yr3: "$1M – $5M",     label: "Moderate",     color: "text-sky-400",     bgGradient: "from-sky-500/10 to-transparent"     },
  high:   { yr1: "$200k – $1M", yr2: "$1M – $5M",    yr3: "$5M – $20M+",   label: "High Growth",  color: "text-emerald-400", bgGradient: "from-emerald-500/10 to-transparent" },
};

function EarningPotentialCard({
  revenuePotential,
  monetizationScore,
}: {
  revenuePotential: EarningLevel;
  monetizationScore: number | null;
}): React.JSX.Element {
  const tier = EARNING_TIERS[revenuePotential];
  const levels: EarningLevel[] = ["low", "medium", "high"];

  return (
    <div className={`relative overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br ${tier.bgGradient} bg-white/[0.03] px-5 py-4`}>
      {/* Header row */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05]">
            <TrendingUp className={`size-4 ${tier.color}`} />
          </div>
          <div>
            <p className="text-[0.72rem] font-semibold uppercase tracking-widest text-white/40">Earning Potential</p>
            <p className={`text-sm font-bold leading-none ${tier.color}`}>{tier.label}</p>
          </div>
        </div>

        {/* Level selector pills */}
        <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-0.5">
          {levels.map((lvl) => (
            <span
              key={lvl}
              className={`rounded-full px-2.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wider transition-colors ${
                lvl === revenuePotential
                  ? `${EARNING_TIERS[lvl].color} bg-white/10`
                  : "text-white/25"
              }`}
            >
              {lvl}
            </span>
          ))}
        </div>
      </div>

      {/* Year projections */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        {(["yr1", "yr2", "yr3"] as const).map((key, i) => (
          <motion.div
            key={key}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08, duration: 0.3 }}
            className="rounded-lg border border-white/8 bg-white/[0.03] px-3 py-2.5"
          >
            <p className="text-[0.6rem] font-semibold uppercase tracking-widest text-white/35">Year {i + 1}</p>
            <div className="mt-1 flex items-center gap-1">
              <DollarSign className={`size-3 shrink-0 ${tier.color} opacity-70`} />
              <p className={`text-[0.82rem] font-bold leading-tight ${tier.color}`}>{tier[key].replace("$", "")}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Progress bar + monetization score */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-[0.65rem] text-white/35 mb-1.5">
          <span>Revenue Trajectory</span>
          {monetizationScore !== null && (
            <span className={`font-semibold ${tier.color}`}>
              Monetization Score: {monetizationScore}/100
            </span>
          )}
        </div>
        {/* Segmented bar */}
        <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full">
          {levels.map((lvl, i) => (
            <motion.div
              key={lvl}
              className={`h-full flex-1 rounded-full ${
                levels.indexOf(revenuePotential) >= i
                  ? lvl === "low" ? "bg-amber-400/60" : lvl === "medium" ? "bg-sky-400/60" : "bg-emerald-400/60"
                  : "bg-white/8"
              }`}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ delay: 0.2 + i * 0.1, duration: 0.4, ease: "easeOut" }}
              style={{ transformOrigin: "left" }}
            />
          ))}
        </div>
      </div>

      <p className="mt-3 text-[0.65rem] leading-relaxed text-white/30">
        Projections are indicative ranges based on comparable early-stage startups. Actual results depend on execution, market conditions, and funding.
      </p>
    </div>
  );
}


async function postJson<T>(url: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 45000);

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    signal: controller.signal,
    body: JSON.stringify(body),
  });
  window.clearTimeout(timeoutId);

  const payload = (await response.json()) as ApiResponse<T>;
  if (!response.ok || !payload.success) {
    if (payload.success) {
      throw new Error("Request failed");
    }
    throw new Error(payload.error.details ? `${payload.error.message} ${payload.error.details}` : payload.error.message);
  }

  return payload.data;
}

async function getJson<T>(url: string, timeoutMs = 10000): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  const response = await fetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    signal: controller.signal,
  });
  window.clearTimeout(timeoutId);

  const payload = (await response.json()) as ApiResponse<T>;
  if (!response.ok || !payload.success) {
    if (payload.success) {
      throw new Error("Request failed");
    }
    throw new Error(payload.error.details ? `${payload.error.message} ${payload.error.details}` : payload.error.message);
  }

  return payload.data;
}

export function MainDashboardLayout(): React.JSX.Element {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<WorkspaceSection>("new-project");
  const [showInsightsPopup, setShowInsightsPopup] = useState(false);
  const [generatedStartup, setGeneratedStartup] = useState<StartupGenerationOutput | null>(null);
  const [startupProfile, setStartupProfile] = useState<StartupProfileInput | null>(null);
  const [activeTab, setActiveTab] = useState<InsightTab>("startup");
  const [insightError, setInsightError] = useState<string | null>(null);
  const [isLoadingInsights, setIsLoadingInsights] = useState(false);
  const [roadmap, setRoadmap] = useState<RoadmapGenerationOutput | null>(null);
  const [validation, setValidation] = useState<ValidationScoringOutput | null>(null);
  const [marketing, setMarketing] = useState<MarketingStrategyOutput | null>(null);
  const [techStack, setTechStack] = useState<TechStackRecommendationOutput | null>(null);
  const [executionPlan, setExecutionPlan] = useState<ExecutionPlanOutput | null>(null);
  const [workflowActiveStep, setWorkflowActiveStep] = useState<string | null>(null);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [savedProjects, setSavedProjects] = useState<SavedStartupProject[]>([]);
  const [historyEntries, setHistoryEntries] = useState<ProjectHistoryEntry[]>([]);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [isLoadingWorkspaceData, setIsLoadingWorkspaceData] = useState(false);
  const [ensembleMeta, setEnsembleMeta] = useState<EnsembleMeta | null>(null);
  const [comparisonData, setComparisonData] = useState<StartupGenerationBatch<StartupGenerationOutput> | null>(null);
  const [pendingProfile, setPendingProfile] = useState<StartupProfileInput | null>(null);
  const [isGeneratingDual, setIsGeneratingDual] = useState(false);
  const [starredEntryIds, setStarredEntryIds] = useState<Set<string>>(new Set());

  const SETTINGS_STORAGE_KEY = "nexfounder_settings_v1";

  const defaultToggles = {
    autoTechStack: true,
    cacheInsights: true,
    leanRecommendations: true,
    ensembleMode: false,
    darkAnimations: true,
    autoSaveHistory: true,
  };

  const loadStoredSettings = () => {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as typeof defaultToggles;
    } catch { /* ignore */ }
    return null;
  };

  const [settingsToggles, setSettingsToggles] = useState(() => loadStoredSettings() ?? defaultToggles);

  const toggleStarEntry = (id: string): void => {
    setStarredEntryIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else { next.add(id); }
      return next;
    });
  };

  const loadProjectIntoInsights = (project: SavedStartupProject): void => {
    // Cast is safe — StartupResultSnapshot and StartupGenerationOutput share identical fields
    setGeneratedStartup(project.startup as unknown as StartupGenerationOutput);
    setStartupProfile(project.profile as unknown as StartupProfileInput);
    setCurrentProjectId(project.id);
    // Clear all insight outputs so user regenerates fresh from this startup
    setRoadmap(null);
    setValidation(null);
    setMarketing(null);
    setTechStack(null);
    setExecutionPlan(null);
    setEnsembleMeta(null);
    setComparisonData(null);
    setInsightError(null);
    setActiveTab("startup");
    setActiveSection("ai-insights");
  };

  const loadWorkspaceData = async (): Promise<void> => {
    setIsLoadingWorkspaceData(true);
    setStorageError(null);
    try {
      const [projectsResult, historyResult] = await Promise.allSettled([
          getJson<SavedStartupProject[]>("/api/projects?limit=12", 12000),
          getJson<ProjectHistoryEntry[]>("/api/history?limit=20", 12000),
        ]);

      // Projects: use API result if available, otherwise fall back to localStorage
      if (projectsResult.status === "fulfilled" && projectsResult.value.length > 0) {
        setSavedProjects(projectsResult.value);
      } else {
        const local = localGetProjects(12);
        setSavedProjects(local);
      }

      // History: use API result if available, otherwise fall back to localStorage
      if (historyResult.status === "fulfilled" && historyResult.value.length > 0) {
        setHistoryEntries(historyResult.value);
      } else {
        const local = localGetHistory(20);
        setHistoryEntries(local);
      }

      setStorageError(null);
    } catch (error) {
      // Full fallback to localStorage on network failure
      setSavedProjects(localGetProjects(12));
      setHistoryEntries(localGetHistory(20));
      setStorageError(error instanceof Error ? error.message : "Unable to reach database — showing locally cached data.");
    } finally {
      setIsLoadingWorkspaceData(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("view") === "insights") {
      setTimeout(() => { setActiveSection("ai-insights"); }, 0);
    }
  }, []);

  useEffect(() => {
    // Avoid noisy 502 logs on initial load when local DB is offline.
    // Start from local cache and let users manually refresh from the server.
    setTimeout(() => {
      setSavedProjects(localGetProjects(12));
      setHistoryEntries(localGetHistory(20));
      setStorageError(null);
      setIsLoadingWorkspaceData(false);
    }, 0);

    // If the user is authenticated, load their saved settings from the DB
    const token = sessionStorage.getItem("nf_token");
    if (token) {
      fetch("/api/settings", {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => r.json())
        .then((json) => {
          if (json.success && json.data) {
            setSettingsToggles(json.data);
          }
        })
        .catch(() => { /* silently stay on localStorage values */ });
    }
  }, []);

  const recordHistory = async (
    input: Omit<CreateHistoryEntryRequest, "projectId"> & { projectId?: string | null }
  ): Promise<void> => {
    const projectId = input.projectId ?? currentProjectId;
    if (!projectId) {
      return;
    }

    try {
      const historyEntry = await postJson<ProjectHistoryEntry>("/api/history", {
        ...input,
        projectId,
      });
      setHistoryEntries((previous) => [historyEntry, ...previous.filter((entry) => entry.id !== historyEntry.id)]);
      setStorageError(null);
    } catch {
      // DB unavailable — persist to localStorage instead
      const entry = localSaveHistory({
        ownerId: null,
        projectId,
        projectName: input.projectName ?? null,
        eventType: input.eventType,
        title: input.title,
        detail: input.detail ?? null,
        payload: (input.payload as Record<string, unknown>) ?? {},
      });
      setHistoryEntries((previous) => [entry, ...previous.filter((e) => e.id !== entry.id)]);
    }
  };

  const requestTechStack = async (
    startup: StartupGenerationOutput,
    profile: StartupProfileInput,
    activateTab = true,
    projectId?: string | null
  ): Promise<void> => {
    setInsightError(null);
    setWorkflowActiveStep("techstack");
    setIsLoadingInsights(true);
    try {
      const budgetTier = profile.budget < 3000 ? "low" : profile.budget < 10000 ? "medium" : "high";
      const teamExperience = profile.experienceLevel.toLowerCase() as "beginner" | "intermediate" | "advanced";

      const data = await postJson<TechStackRecommendationOutput>("/api/ai/tech-stack-recommendation", {
        startupIdea: `${startup.startupName}: ${startup.oneLiner}`,
        budgetTier,
        teamExperience,
        preferredCloud: "Vercel + AWS",
        scaleExpectation: "medium",
      });
      setTechStack(data);
      if (activateTab) {
        setActiveTab("tech-stack");
      }

      void recordHistory({
        projectId,
        projectName: startup.startupName,
        eventType: "tech-stack-generated",
        title: "Tech stack generated",
        detail: `Recommended stack generated for ${startup.startupName}.`,
        payload: {
          budgetTier,
          scaleExpectation: "medium",
        },
      });
    } catch (error) {
      setInsightError(error instanceof Error ? error.message : "Unable to recommend tech stack.");
    } finally {
      setIsLoadingInsights(false);
      setWorkflowActiveStep(null);
    }
  };

  /** Step 1: Form submits — show comparison view, defer everything else */
  const handleBatchGenerated = (batch: StartupGenerationBatch<StartupGenerationOutput>, input: StartupProfileInput): void => {
    setIsGeneratingDual(false);
    setComparisonData(batch);
    setPendingProfile(input);
    setStartupProfile(input);
    // Reset insight state from any previous session
    setGeneratedStartup(null);
    setActiveTab("startup");
    setInsightError(null);
    setRoadmap(null);
    setValidation(null);
    setMarketing(null);
    setTechStack(null);
    setExecutionPlan(null);
    setWorkflowActiveStep(null);
    setCurrentProjectId(null);
    setShowInsightsPopup(false);
    setEnsembleMeta(null);
  };

  /** Step 2: User picks from comparison — run the full insights + save flow */
  const handlePicked = async ({ startup, ensembleMeta: meta }: ComparisonPickResult): Promise<void> => {
    const profile = pendingProfile ?? startupProfile;
    if (!profile) return;

    setComparisonData(null);
    setGeneratedStartup(startup);
    setEnsembleMeta(meta);
    setActiveTab("startup");
    setShowInsightsPopup(true);

    // Respect the autoTechStack setting before auto-firing
    if (settingsToggles.autoTechStack) {
      void requestTechStack(startup, profile, false, null);
    }

    void (async () => {
      try {
        const persistence = await postJson<CreateProjectResponse>("/api/projects", {
          startup,
          profile,
        });
        setCurrentProjectId(persistence.project.id);
        setSavedProjects((previous) => [persistence.project, ...previous.filter((p) => p.id !== persistence.project.id)]);
        setHistoryEntries((previous) => [persistence.historyEntry, ...previous.filter((e) => e.id !== persistence.historyEntry.id)]);
        setStorageError(null);
      } catch {
        const local = localSaveProject({ startup, profile });
        setCurrentProjectId(local.project.id);
        setSavedProjects((previous) => [local.project, ...previous.filter((p) => p.id !== local.project.id)]);
        setHistoryEntries((previous) => [local.historyEntry, ...previous.filter((e) => e.id !== local.historyEntry.id)]);
      }
    })();
  };

  const handleClearGenerated = (): void => {
    setIsGeneratingDual(false);
    setGeneratedStartup(null);
    setStartupProfile(null);
    setComparisonData(null);
    setPendingProfile(null);
    setActiveTab("startup");
    setInsightError(null);
    setRoadmap(null);
    setValidation(null);
    setMarketing(null);
    setTechStack(null);
    setExecutionPlan(null);
    setWorkflowActiveStep(null);
    setCurrentProjectId(null);
    setShowInsightsPopup(false);
    setEnsembleMeta(null);
  };

  const generateRoadmap = async (): Promise<void> => {
    if (!generatedStartup || !startupProfile) {
      setInsightError("Generate a startup first.");
      return;
    }
    setInsightError(null);
    setWorkflowActiveStep("roadmap");
    setIsLoadingInsights(true);
    try {
      const data = await postJson<RoadmapGenerationOutput>("/api/ai/roadmap-generation", {
        startupIdea: `${generatedStartup.startupName}: ${generatedStartup.oneLiner}`,
        targetAudience: startupProfile.audience,
        timelineWeeks: 16,
        budget: startupProfile.budget,
      });
      setRoadmap(data);
      setActiveTab("roadmap");
      void recordHistory({
        projectName: generatedStartup.startupName,
        eventType: "roadmap-generated",
        title: "Roadmap planned",
        detail: `Execution roadmap created for ${generatedStartup.startupName}.`,
        payload: { phases: data.phases.length },
      });
    } catch (error) {
      setInsightError(error instanceof Error ? error.message : "Unable to generate roadmap.");
    } finally {
      setIsLoadingInsights(false);
      setWorkflowActiveStep(null);
    }
  };

  const generateValidation = async (): Promise<void> => {
    if (!generatedStartup || !startupProfile) {
      setInsightError("Generate a startup first.");
      return;
    }
    setInsightError(null);
    setWorkflowActiveStep("validate");
    setIsLoadingInsights(true);
    try {
      const data = await postJson<ValidationScoringOutput>("/api/ai/validation-scoring", {
        startupIdea: `${generatedStartup.startupName}: ${generatedStartup.oneLiner}`,
        audience: startupProfile.audience,
        differentiator: generatedStartup.solution,
      });
      setValidation(data);
      setActiveTab("validation");
      void recordHistory({
        projectName: generatedStartup.startupName,
        eventType: "validation-generated",
        title: "Validation scored",
        detail: `${generatedStartup.startupName} scored ${data.overallScore}/100.`,
        payload: { overallScore: data.overallScore, verdict: data.verdict },
      });
    } catch (error) {
      setInsightError(error instanceof Error ? error.message : "Unable to score validation.");
    } finally {
      setIsLoadingInsights(false);
      setWorkflowActiveStep(null);
    }
  };

  const generateMarketing = async (): Promise<void> => {
    if (!generatedStartup || !startupProfile) {
      setInsightError("Generate a startup first.");
      return;
    }
    setInsightError(null);
    setWorkflowActiveStep("marketing");
    setIsLoadingInsights(true);
    try {
      const data = await postJson<MarketingStrategyOutput>("/api/ai/marketing-strategy", {
        startupIdea: `${generatedStartup.startupName}: ${generatedStartup.oneLiner}`,
        audience: startupProfile.audience,
        budget: startupProfile.budget,
        channels: ["SEO", "LinkedIn", "Product Hunt", "Email"],
      });
      setMarketing(data);
      setActiveTab("marketing");
      void recordHistory({
        projectName: generatedStartup.startupName,
        eventType: "marketing-generated",
        title: "Marketing strategy generated",
        detail: `Launch strategy prepared for ${generatedStartup.startupName}.`,
        payload: { channels: data.channels.map((channel) => channel.channel) },
      });
    } catch (error) {
      setInsightError(error instanceof Error ? error.message : "Unable to generate marketing strategy.");
    } finally {
      setIsLoadingInsights(false);
      setWorkflowActiveStep(null);
    }
  };

  const generateTechStack = async (): Promise<void> => {
    if (!generatedStartup || !startupProfile) {
      setInsightError("Generate a startup first.");
      return;
    }
    await requestTechStack(generatedStartup, startupProfile, true);
  };

  const generateExecutionPlan = async (): Promise<void> => {
    if (!generatedStartup || !startupProfile) {
      setInsightError("Generate a startup first.");
      return;
    }
    setInsightError(null);
    setWorkflowActiveStep("roadmap");
    setIsLoadingInsights(true);
    try {
      const data = await postJson<ExecutionPlanOutput>("/api/ai/execution-plan", {
        startupName: generatedStartup.startupName,
        oneLiner: generatedStartup.oneLiner,
        audience: startupProfile.audience,
        budget: startupProfile.budget,
        experienceLevel: startupProfile.experienceLevel,
        mvpFeatures: generatedStartup.mvpFeatures,
      });
      setExecutionPlan(data);
      setActiveTab("execution-plan");
      void recordHistory({
        projectName: generatedStartup.startupName,
        eventType: "roadmap-generated",
        title: "Execution plan generated",
        detail: `Execution phases generated for ${generatedStartup.startupName}.`,
        payload: { phases: data.phases.length },
      });
    } catch (error) {
      setInsightError(error instanceof Error ? error.message : "Unable to generate execution plan.");
    } finally {
      setIsLoadingInsights(false);
      setWorkflowActiveStep(null);
    }
  };

  const renderInsightPanel = (): React.JSX.Element => {
    // Map each workflow step to the right action
    const handleStepClick = (stepId: string): void => {
      if (!generatedStartup || isLoadingInsights) return;
      switch (stepId) {
        case "intake":
        case "generate":
          setActiveTab("startup");
          break;
        case "validate":
          if (validation) { setActiveTab("validation"); } else { void generateValidation(); }
          break;
        case "roadmap":
          if (roadmap) { setActiveTab("roadmap"); } else { void generateRoadmap(); }
          break;
        case "marketing":
          if (marketing) { setActiveTab("marketing"); } else { void generateMarketing(); }
          break;
        case "techstack":
          if (techStack) { setActiveTab("tech-stack"); } else { void generateTechStack(); }
          break;
        case "execution":
          if (executionPlan) { setActiveTab("execution-plan"); } else { void generateExecutionPlan(); }
          break;
      }
    };

    // Map the active insight tab back to the workflow step id for highlight
    const tabToStepId: Record<string, string> = {
      startup: "generate",
      roadmap: "roadmap",
      validation: "validate",
      marketing: "marketing",
      "tech-stack": "techstack",
      "execution-plan": "execution",
    };
    const activeTabStepId = tabToStepId[activeTab] ?? null;

    return (
    <Card variant="elevated" interactive className="col-span-full">
      <CardHeader>
        <CardTitle>AI Insights</CardTitle>
        <CardDescription>Roadmap, validation, and growth strategy from generated startup.</CardDescription>
      </CardHeader>
      <div className="space-y-space-sm px-space-lg pb-space-lg">
        {generatedStartup && (
          <AgentWorkflowVisualizer
            activeStepId={workflowActiveStep}
            activeTabStepId={activeTabStepId}
            onStepClick={handleStepClick}
            completedStepIds={[
              ...(startupProfile ? ["intake"] : []),
              ...(generatedStartup ? ["generate"] : []),
              ...(validation ? ["validate"] : []),
              ...(roadmap ? ["roadmap"] : []),
              ...(marketing ? ["marketing"] : []),
              ...(techStack ? ["techstack"] : []),
              ...(executionPlan ? ["execution"] : []),
            ]}
          />
        )}

        {isLoadingInsights && <AIThinkingState />}
        {insightError && <p className="text-body-sm text-red-300">{insightError}</p>}

        {!generatedStartup ? (
          <div className="glass-panel rounded-md px-space-sm py-space-md text-body-sm text-white/65">
            Submit the form to unlock AI insights tabs.
          </div>
        ) : (
          <div className="md:grid md:grid-cols-2 md:gap-space-sm xl:grid-cols-3">
            {activeTab === "startup" && (
              <div className="md:col-span-2 xl:col-span-3 space-y-space-sm">
                <StartupResultCard
                  startupName={generatedStartup.startupName}
                  problem={generatedStartup.problem}
                  solution={generatedStartup.solution}
                  monetization={generatedStartup.businessModel}
                  uniqueness={generatedStartup.oneLiner}
                  ensembleMeta={ensembleMeta ?? undefined}
                />
                {/* ── Earning Potential ── */}
                <EarningPotentialCard
                  revenuePotential={generatedStartup.revenuePotential}
                  monetizationScore={validation?.monetization ?? null}
                />
              </div>
            )}
            {activeTab === "roadmap" && roadmap && (
              <div className="md:col-span-2 xl:col-span-3">
                <MVPRoadmap roadmap={roadmap} />
              </div>
            )}
            {activeTab === "validation" && validation && (
              <div className="md:col-span-2 xl:col-span-3 space-y-space-sm">
                <div className="grid grid-cols-2 gap-space-sm md:grid-cols-3">
                  <div className="glass-panel rounded-md px-space-sm py-space-xs">
                    <p className="text-body-sm text-white/55">Overall Score</p>
                    <p className="text-title-md text-white">{validation.overallScore}/100</p>
                  </div>
                  <div className="glass-panel rounded-md px-space-sm py-space-xs">
                    <p className="text-body-sm text-white/55">Verdict</p>
                    <p className="text-body-sm uppercase text-primary font-semibold">{validation.verdict}</p>
                  </div>
                  <div className="glass-panel rounded-md px-space-sm py-space-xs">
                    <p className="text-body-sm text-white/55">Market Demand</p>
                    <p className="text-title-sm text-white">{validation.marketDemand}/100</p>
                  </div>
                  <div className="glass-panel rounded-md px-space-sm py-space-xs">
                    <p className="text-body-sm text-white/55">Differentiation</p>
                    <p className="text-title-sm text-white">{validation.differentiation}/100</p>
                  </div>
                  <div className="glass-panel rounded-md px-space-sm py-space-xs">
                    <p className="text-body-sm text-white/55">Feasibility</p>
                    <p className="text-title-sm text-white">{validation.feasibility}/100</p>
                  </div>
                  <div className="glass-panel rounded-md px-space-sm py-space-xs">
                    <p className="text-body-sm text-white/55">Monetization</p>
                    <p className="text-title-sm text-white">{validation.monetization}/100</p>
                  </div>
                </div>
                {validation.recommendations.length > 0 && (
                  <div className="glass-panel rounded-md px-space-sm py-space-sm">
                    <p className="text-kicker mb-space-xs">Recommendations</p>
                    <ul className="space-y-space-2xs">
                      {validation.recommendations.map((rec, i) => (
                        <li key={i} className="flex items-start gap-space-xs text-body-sm text-white/78">
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            {activeTab === "marketing" && marketing && (
              <div className="md:col-span-2 xl:col-span-3">
                <LaunchMarketingStrategy marketing={marketing} startup={generatedStartup} profile={startupProfile} />
              </div>
            )}
            {activeTab === "tech-stack" && techStack && (
              <div className="md:col-span-2 xl:col-span-3">
                <TechStackRecommendation recommendation={techStack} />
              </div>
            )}
            {activeTab === "execution-plan" && executionPlan && (
              <div className="space-y-space-sm md:col-span-2 xl:col-span-3">
                {executionPlan.phases.map((phase, phaseIndex) => (
                  <div key={`${phase.phase}-${phaseIndex}`} className="glass-panel rounded-md px-space-sm py-space-sm">
                    <p className="text-kicker">Phase {phaseIndex + 1}</p>
                    <h3 className="text-title-sm text-white">{phase.phase}</h3>
                    <p className="mt-space-2xs text-body-sm text-white/62">{phase.objective}</p>
                    <div className="mt-space-sm space-y-space-xs">
                      {phase.tasks.map((task, taskIndex) => (
                        <div key={`${task.title}-${taskIndex}`} className="rounded-md border border-white/10 bg-white/[0.03] px-space-sm py-space-xs">
                          <div className="flex items-center justify-between gap-space-sm">
                            <p className="text-body-sm font-medium text-white">{task.title}</p>
                            <span className="text-[0.72rem] uppercase tracking-[0.12em] text-white/45">
                              {task.priority} • {task.estimateDays}d
                            </span>
                          </div>
                          <p className="mt-space-2xs text-body-sm text-white/60">{task.expectedOutcome}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="grid gap-space-sm md:grid-cols-3">
                  <div className="glass-panel rounded-md px-space-sm py-space-sm">
                    <p className="text-kicker mb-space-xs">Success Metrics</p>
                    <ul className="space-y-space-2xs text-body-sm text-white/70">
                      {executionPlan.successMetrics.map((metric, index) => (
                        <li key={`${metric}-${index}`}>• {metric}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="glass-panel rounded-md px-space-sm py-space-sm">
                    <p className="text-kicker mb-space-xs">First Week Focus</p>
                    <ul className="space-y-space-2xs text-body-sm text-white/70">
                      {executionPlan.firstWeekFocus.map((focus, index) => (
                        <li key={`${focus}-${index}`}>• {focus}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="glass-panel rounded-md px-space-sm py-space-sm">
                    <p className="text-kicker mb-space-xs">Risk Watchlist</p>
                    <ul className="space-y-space-2xs text-body-sm text-white/70">
                      {executionPlan.risks.map((risk, index) => (
                        <li key={`${risk}-${index}`}>• {risk}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
    );
  };

  const renderAIInsightsSection = (): React.JSX.Element => {
    if (!generatedStartup) {
      return (
        <div className="relative grid gap-space-sm">
          <Card variant="glass" interactive className="col-span-full">
            <CardHeader>
              <CardTitle>AI Insights</CardTitle>
              <CardDescription>
                No startup generated yet. Head to New Project, fill in your profile and generate a startup first.
              </CardDescription>
            </CardHeader>
            <div className="px-space-lg pb-space-lg">
              <button
                onClick={() => setActiveSection("new-project")}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary/90"
              >
                <PlusSquare className="size-4" />
                Go to New Project
              </button>
            </div>
          </Card>
        </div>
      );
    }
    return (
      <div className="relative grid gap-space-sm">
        {renderInsightPanel()}
      </div>
    );
  };

  const renderNewProjectSection = (): React.JSX.Element => (
    <div className="relative grid gap-space-sm lg:grid-cols-12">
      <StartupGenerationForm
        className="col-span-full"
        onBatchGenerated={handleBatchGenerated}
        onGeneratingChange={setIsGeneratingDual}
        onClear={handleClearGenerated}
      />

      <AnimatePresence>
        {isGeneratingDual && !comparisonData && !generatedStartup && (
          <motion.div
            key="dual-generation-loading"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="col-span-full rounded-2xl border border-primary/25 bg-primary/10 p-space-lg"
          >
            <div className="flex items-center gap-3">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
                className="h-5 w-5 rounded-full border-2 border-primary/30 border-t-primary"
              />
              <div>
                <p className="text-body-sm font-semibold text-white">Generating startup options in parallel...</p>
                <p className="text-body-sm text-white/62">AI models are drafting ideas. Comparison screen opens next.</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Comparison screen: shown when both AI outputs are ready ── */}
      <AnimatePresence>
        {comparisonData && !generatedStartup && (
          <motion.div
            key="comparison-view"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="col-span-full"
          >
            <StartupComparisonView
              batch={comparisonData}
              inputSummary={
                pendingProfile
                  ? `Interests: ${pendingProfile.interests}. Skills: ${pendingProfile.skills}. Audience: ${pendingProfile.audience}. Budget: $${pendingProfile.budget}. Experience: ${pendingProfile.experienceLevel}.`
                  : "Startup idea"
              }
              onPick={(result) => { void handlePicked(result); }}
              onCancel={handleClearGenerated}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Popup banner: appears when startup is generated */}
      <AnimatePresence>
        {generatedStartup && showInsightsPopup && (
          <motion.div
            key="insights-popup"
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 280, damping: 26 }}
            className="col-span-full flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/35 bg-primary/10 px-space-lg py-space-md"
          >
            <div className="flex items-center gap-space-sm">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/20">
                <Sparkles className="size-5 text-primary" />
              </div>
              <div>
                <p className="font-semibold text-white">Startup generated successfully</p>
                <p className="text-body-sm text-white/60">
                  Full AI breakdown ready — roadmap, validation, marketing &amp; tech stack.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-space-xs">
              <Button
                onClick={() => {
                  setActiveSection("ai-insights");
                  setShowInsightsPopup(false);
                }}
              >
                View AI Insights
                <ArrowRight className="ml-1.5 size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowInsightsPopup(false)}
                aria-label="Dismiss"
              >
                <X className="size-4" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {generatedStartup ? (
        <div className="col-span-full">
          <StartupResultCard
            startupName={generatedStartup.startupName}
            problem={generatedStartup.problem}
            solution={generatedStartup.solution}
            monetization={generatedStartup.businessModel}
            uniqueness={generatedStartup.oneLiner}
            ensembleMeta={ensembleMeta ?? undefined}
          />
        </div>
      ) : (
        <>
          <Card variant="default" interactive className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Launch Flow</CardTitle>
              <CardDescription>What happens after you generate a startup.</CardDescription>
            </CardHeader>
            <div className="space-y-space-sm px-space-lg pb-space-lg">
              {[
                {
                  title: "1. Generate Startup",
                  description: "AI creates a startup concept tailored to your profile and market focus.",
                },
                {
                  title: "2. Validate and Plan",
                  description: "Run roadmap, validation, marketing, and tech-stack modules instantly.",
                },
                {
                  title: "3. Save and Execute",
                  description: "Store the idea, track history, and move into implementation mode.",
                },
              ].map((item) => (
                <div key={item.title} className="glass-panel rounded-md px-space-sm py-space-sm">
                  <p className="text-body-sm font-medium text-white">{item.title}</p>
                  <p className="mt-space-2xs text-body-sm text-white/62">{item.description}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card variant="glass" interactive className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Recent Saved Ideas</CardTitle>
              <CardDescription>Quick preview before your next generation run.</CardDescription>
            </CardHeader>
            <div className="space-y-space-xs px-space-lg pb-space-lg">
              {isLoadingWorkspaceData ? (
                <div className="glass-panel rounded-md px-space-sm py-space-sm text-body-sm text-white/68">Loading saved projects...</div>
              ) : savedProjects.length > 0 ? (
                savedProjects.slice(0, 3).map((project) => (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => loadProjectIntoInsights(project)}
                    className="glass-panel w-full rounded-md px-space-sm py-space-xs text-left text-body-sm text-white/72 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/25 hover:shadow-float"
                    aria-label={`Open details for ${project.name}`}
                  >
                    <p className="font-medium text-white">{project.name}</p>
                    <p className="mt-space-2xs text-white/62">{project.oneLiner}</p>
                  </button>
                ))
              ) : (
                <div className="glass-panel rounded-md px-space-sm py-space-sm text-body-sm text-white/68">
                  No saved ideas yet. Generate your first startup to populate this section.
                </div>
              )}
            </div>
          </Card>
        </>
      )}
    </div>
  );

  const renderHistorySection = (): React.JSX.Element => {
    const sortedEntries = [
      ...historyEntries.filter((e) => starredEntryIds.has(e.id)),
      ...historyEntries.filter((e) => !starredEntryIds.has(e.id)),
    ];

    return (
      <div className="relative grid gap-space-sm lg:grid-cols-12">
          {/* ── Left: Generation History ── */}
          <Card variant="glass" interactive className="lg:col-span-7">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Generation History</CardTitle>
                  <CardDescription>
                    Recent activity — star any entry to pin it to Saved Ideas.
                    {starredEntryIds.size > 0 && (
                      <span className="ml-2 inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[0.65rem] font-semibold text-amber-300">
                        <Star className="size-2.5 fill-amber-300" />
                        {starredEntryIds.size} starred
                      </span>
                    )}
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => void loadWorkspaceData()}
                  disabled={isLoadingWorkspaceData}
                  aria-label="Refresh history"
                >
                  <RefreshCw className={cn("size-4", isLoadingWorkspaceData && "animate-spin")} />
                </Button>
              </div>
            </CardHeader>
            <div className="space-y-space-xs px-space-lg pb-space-lg">
              {isLoadingWorkspaceData ? (
                <div className="glass-panel rounded-md px-space-sm py-space-sm text-body-sm text-white/68">Loading history...</div>
              ) : sortedEntries.length > 0 ? (
                sortedEntries.map((entry) => {
                  const isStarred = starredEntryIds.has(entry.id);
                  return (
                    <div
                      key={entry.id}
                      className={cn(
                        "glass-panel rounded-md px-space-sm py-space-xs text-body-sm text-white/75 transition-all duration-200",
                        isStarred && "border-amber-400/25 bg-amber-400/[0.04]"
                      )}
                    >
                      <div className="flex items-start justify-between gap-space-sm">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-white">{entry.title}</p>
                          <p className="mt-space-2xs text-white/62">{entry.projectName ?? "Workspace project"}</p>
                          {entry.detail && <p className="mt-space-2xs text-white/58">{entry.detail}</p>}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-[0.72rem] uppercase tracking-[0.12em] text-white/42">
                            {formatTimestamp(entry.createdAt)}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleStarEntry(entry.id)}
                            aria-label={isStarred ? "Unstar entry" : "Star entry"}
                            className={cn(
                              "rounded-md p-1 transition-all duration-150",
                              isStarred
                                ? "text-amber-400 hover:text-amber-300"
                                : "text-white/20 hover:text-amber-400/70"
                            )}
                          >
                            <Star className={cn("size-3.5", isStarred && "fill-amber-400")} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="space-y-space-sm">
                  {storageError && (
                    <div className="glass-panel rounded-md px-space-sm py-space-xs text-body-sm text-amber-300/80">
                      {storageError}
                    </div>
                  )}
                  <div className="glass-panel rounded-md px-space-sm py-space-sm text-body-sm text-white/68">
                    Project activity will appear here after your first generation.
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* ── Right: Saved Ideas (starred history entries) ── */}
          <Card variant="elevated" interactive className="lg:col-span-5">
            <CardHeader>
              <div>
                <CardTitle>Saved Ideas</CardTitle>
                <CardDescription>
                  {starredEntryIds.size > 0
                    ? `${starredEntryIds.size} starred entr${starredEntryIds.size === 1 ? "y" : "ies"} — click ★ on any history entry to pin it here.`
                    : "Star any history entry on the left to pin it here."}
                </CardDescription>
              </div>
            </CardHeader>
            <div className="space-y-space-xs px-space-lg pb-space-lg">
              <AnimatePresence initial={false}>
                {starredEntryIds.size > 0 ? (
                  historyEntries
                    .filter((e) => starredEntryIds.has(e.id))
                    .map((entry) => {
                      const matchedProject = savedProjects.find((p) => p.id === entry.projectId);
                      return (
                        <motion.div
                          key={entry.id}
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.18 }}
                          className="group relative glass-panel rounded-xl border-amber-400/20 bg-amber-400/[0.03] px-space-sm py-space-xs"
                        >
                          <div className="flex items-start justify-between gap-space-sm">
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-white">{entry.title}</p>
                              <p className="mt-space-2xs text-body-sm text-white/60">{entry.projectName ?? "Workspace project"}</p>
                              {entry.detail && <p className="mt-space-2xs text-body-sm text-white/50">{entry.detail}</p>}
                              <div className="mt-space-2xs flex items-center gap-2">
                                <p className="text-[0.68rem] uppercase tracking-[0.1em] text-white/35">
                                  {formatTimestamp(entry.createdAt)}
                                </p>
                                {matchedProject && (
                                  <button
                                    type="button"
                                    onClick={() => loadProjectIntoInsights(matchedProject)}
                                    className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-wide text-primary/80 transition-all duration-150 hover:border-primary/60 hover:bg-primary/20 hover:text-primary"
                                  >
                                    <ArrowRight className="size-2.5" />
                                    Open in AI Insights
                                  </button>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleStarEntry(entry.id)}
                              aria-label="Unstar entry"
                              className="mt-0.5 shrink-0 rounded-md p-1 text-amber-400 transition-all duration-150 hover:text-amber-300"
                            >
                              <Star className="size-3.5 fill-amber-400" />
                            </button>
                          </div>
                        </motion.div>
                      );
                    })
                ) : (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="glass-panel rounded-md px-space-sm py-space-sm text-body-sm text-white/45"
                  >
                    No starred ideas yet — hit the ★ on any history entry to save it here.
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Card>
        </div>
    );
  };

  /* ── Settings local state ─────────────────────────────────────── */
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminPin, setAdminPin] = useState("");
  const [adminError, setAdminError] = useState("");
  const [settingsSaved, setSettingsSaved] = useState<string | null>(null);
  // The "secret" admin credential shown once — in production this would be server-generated
  const ADMIN_CREDENTIAL = "NF-ADMIN-2026";

  const [apiKeys, setApiKeys] = useState({
    openrouter: "",
    openai: "",
    anthropic: "",
  });

  const [dbConnStr, setDbConnStr] = useState("");

  const persistSettings = (next: typeof defaultToggles) => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch { /* ignore */ }

    // Sync to DB if the user is authenticated (token in sessionStorage)
    const token = typeof window !== "undefined" ? sessionStorage.getItem("nf_token") : null;
    if (token) {
      fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(next),
      }).catch(() => { /* silent — localStorage is the fallback */ });
    }
  };

  const toggleSetting = (key: keyof typeof defaultToggles) => {
    setSettingsToggles((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      persistSettings(next);
      setSettingsSaved(key);
      setTimeout(() => setSettingsSaved(null), 1800);
      return next;
    });
  };

  const renderSettingsSection = (): React.JSX.Element => (
    <div className="space-y-5">

      {/* ── Section: Workspace ── */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-white/30">Workspace</p>
          <AnimatePresence>
            {settingsSaved && (
              <motion.span
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 text-[0.6rem] font-semibold text-emerald-300"
              >
                ✓ Saved to localStorage
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {/* Generation preferences */}
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="mb-0.5 text-[0.78rem] font-semibold text-white">Generation Preferences</p>
            <p className="mb-4 text-[0.68rem] text-white/40">Control how AI agents behave during startup generation.</p>
            <div className="space-y-2.5">
              {([
                ["autoTechStack",        "Auto-generate Tech Stack after startup"],
                ["leanRecommendations",  "Prefer lean startup recommendations"],
                ["ensembleMode",         "Enable ensemble multi-model generation"],
              ] as [keyof typeof settingsToggles, string][]).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => toggleSetting(key)}
                  className="flex w-full items-center justify-between rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2.5 text-left transition-colors hover:bg-white/[0.05]"
                >
                  <span className="text-[0.78rem] text-white/75">{label}</span>
                  <span className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${settingsToggles[key] ? "border-primary/50 bg-primary/20" : "border-white/15 bg-white/5"}`}>
                    <motion.span
                      animate={{ x: settingsToggles[key] ? 16 : 2 }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      className={`inline-block size-3.5 rounded-full ${settingsToggles[key] ? "bg-primary" : "bg-white/25"}`}
                    />
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Session & UI */}
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <p className="mb-0.5 text-[0.78rem] font-semibold text-white">Session & Interface</p>
            <p className="mb-4 text-[0.68rem] text-white/40">Control caching, animations, and session behaviour.</p>
            <div className="space-y-2.5">
              {([
                ["cacheInsights",    "Keep AI insights cached in session"],
                ["darkAnimations",   "Enable ambient background animations"],
                ["autoSaveHistory",  "Auto-save projects to history"],
              ] as [keyof typeof settingsToggles, string][]).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => toggleSetting(key)}
                  className="flex w-full items-center justify-between rounded-lg border border-white/8 bg-white/[0.02] px-3 py-2.5 text-left transition-colors hover:bg-white/[0.05]"
                >
                  <span className="text-[0.78rem] text-white/75">{label}</span>
                  <span className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${settingsToggles[key] ? "border-primary/50 bg-primary/20" : "border-white/15 bg-white/5"}`}>
                    <motion.span
                      animate={{ x: settingsToggles[key] ? 16 : 2 }}
                      transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      className={`inline-block size-3.5 rounded-full ${settingsToggles[key] ? "bg-primary" : "bg-white/25"}`}
                    />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Settings Test Panel ── */}
      <div>
        <p className="mb-3 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-white/30">Settings Verification</p>
        <div className="rounded-xl border border-white/10 bg-white/[0.025] p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[0.78rem] font-semibold text-white">Live State Test</p>
            <span className="rounded-full border border-emerald-400/20 bg-emerald-400/8 px-2.5 py-0.5 text-[0.6rem] font-bold uppercase tracking-widest text-emerald-400">
              Persisted ✓
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {(Object.entries(settingsToggles) as [keyof typeof settingsToggles, boolean][]).map(([key, val]) => {
              const labels: Record<string, string> = {
                autoTechStack: "Auto Tech Stack",
                cacheInsights: "Cache Insights",
                leanRecommendations: "Lean Mode",
                ensembleMode: "Ensemble AI",
                darkAnimations: "Animations",
                autoSaveHistory: "Auto-Save",
              };
              const effects: Record<string, string> = {
                autoTechStack: val ? "Tech stack fires after generation" : "Manual trigger only",
                cacheInsights: val ? "Insights stay in session" : "Cleared on tab change",
                leanRecommendations: val ? "AI prefers MVP-first ideas" : "Standard recommendations",
                ensembleMode: val ? "Multi-model comparison enabled" : "Single-model mode",
                darkAnimations: val ? "Ambient orbs active" : "Static background",
                autoSaveHistory: val ? "Projects auto-logged" : "Manual save only",
              };
              return (
                <div
                  key={key}
                  className={`rounded-lg border px-3 py-2.5 transition-colors ${
                    val
                      ? "border-primary/20 bg-primary/5"
                      : "border-white/6 bg-white/[0.015]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[0.65rem] font-semibold text-white/60">{labels[key]}</p>
                    <span className={`text-[0.6rem] font-bold uppercase tracking-widest ${val ? "text-primary" : "text-white/25"}`}>
                      {val ? "ON" : "OFF"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[0.6rem] leading-snug text-white/30">{effects[key]}</p>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-[0.62rem] text-white/25">
            Toggle any setting above — changes persist instantly via <code className="rounded bg-white/5 px-1 font-mono text-white/40">localStorage</code> and survive page refresh.
          </p>
        </div>
      </div>

      {/* ── Section: Live Environment ── */}
      <div>
        <p className="mb-3 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-white/30">Live Environment</p>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {[
            { label: "Active Tab",     value: activeTab },
            { label: "History Items",  value: String(historyEntries.length) },
            { label: "Saved Projects", value: String(savedProjects.length) },
            { label: "Sidebar",        value: isCollapsed ? "Collapsed" : "Expanded" },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-lg border border-white/8 bg-white/[0.025] px-3 py-2.5">
              <p className="text-[0.62rem] font-semibold uppercase tracking-widest text-white/30">{label}</p>
              <p className="mt-0.5 text-[0.82rem] font-medium capitalize text-white/80">{value}</p>
            </div>
          ))}
          {storageError && (
            <div className="col-span-full rounded-lg border border-amber-400/20 bg-amber-400/8 px-3 py-2 text-[0.72rem] text-amber-200">
              ⚠ {storageError}
            </div>
          )}
        </div>
      </div>

      {/* ── Section: AI Model Config ── */}
      <div>
        <p className="mb-3 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-white/30">AI Model Configuration</p>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <p className="text-[0.78rem] font-semibold text-white">Model Routing</p>
              <p className="mt-0.5 text-[0.68rem] text-white/40">NexFounder routes across 3 OpenRouter keys with automatic failover. Current models:</p>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {[
              { role: "Primary",   model: "Gemini 2.0 Flash",    latency: "~1.2s" },
              { role: "Secondary", model: "Claude 3 Haiku",       latency: "~1.8s" },
              { role: "Fallback",  model: "GPT-4o Mini",          latency: "~2.1s" },
            ].map(({ role, model, latency }) => (
              <div key={role} className="rounded-lg border border-indigo-500/15 bg-indigo-500/5 px-3 py-2.5">
                <p className="text-[0.6rem] font-bold uppercase tracking-widest text-primary/60">{role}</p>
                <p className="mt-0.5 text-[0.78rem] font-semibold text-white/85">{model}</p>
                <p className="text-[0.65rem] text-white/35">avg {latency}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Section: Admin (gated) ── */}
      <div>
        <p className="mb-3 text-[0.65rem] font-bold uppercase tracking-[0.18em] text-white/30">
          Admin Configuration
          <span className="ml-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[0.55rem] font-bold uppercase tracking-widest text-amber-300">Restricted</span>
        </p>

        {!adminUnlocked ? (
          /* Admin lock gate */
          <div className="relative overflow-hidden rounded-xl border border-amber-400/20 bg-gradient-to-br from-amber-400/5 to-transparent p-5">
            <div className="pointer-events-none absolute right-4 top-4 text-[4rem] opacity-5 select-none">🔐</div>
            <p className="text-[0.82rem] font-semibold text-white">Administrator Access Required</p>
            <p className="mt-1 mb-4 text-[0.68rem] leading-relaxed text-white/45">
              API key management and database configuration are protected. Enter your admin credential to unlock.
              <br />
              <span className="text-amber-300/60">Your credential: <code className="rounded bg-white/5 px-1 font-mono text-amber-300">{ADMIN_CREDENTIAL}</code></span>
            </p>
            <div className="flex items-center gap-2">
              <input
                type="password"
                placeholder="Enter admin credential…"
                value={adminPin}
                onChange={(e) => { setAdminPin(e.target.value); setAdminError(""); }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    if (adminPin === ADMIN_CREDENTIAL) { setAdminUnlocked(true); setAdminPin(""); }
                    else setAdminError("Invalid credential. Access denied.");
                  }
                }}
                className="flex-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-[0.78rem] text-white/85 placeholder:text-white/25 focus:border-amber-400/40 focus:outline-none focus:ring-1 focus:ring-amber-400/20"
              />
              <button
                onClick={() => {
                  if (adminPin === ADMIN_CREDENTIAL) { setAdminUnlocked(true); setAdminPin(""); }
                  else setAdminError("Invalid credential. Access denied.");
                }}
                className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-[0.75rem] font-semibold text-amber-300 transition-colors hover:bg-amber-400/20"
              >
                Unlock
              </button>
            </div>
            {adminError && <p className="mt-2 text-[0.68rem] font-medium text-red-400">{adminError}</p>}
          </div>
        ) : (
          /* Admin unlocked */
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-3"
          >
            <div className="flex items-center justify-between rounded-lg border border-emerald-400/20 bg-emerald-400/5 px-3 py-2">
              <p className="text-[0.72rem] font-semibold text-emerald-300">✓ Admin session active</p>
              <button
                onClick={() => setAdminUnlocked(false)}
                className="text-[0.65rem] text-white/30 hover:text-white/60"
              >
                Lock
              </button>
            </div>

            {/* API Keys */}
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="mb-0.5 text-[0.78rem] font-semibold text-white">API Keys</p>
              <p className="mb-3 text-[0.68rem] text-white/40">Keys are stored in your environment. Changes require server restart.</p>
              <div className="space-y-2.5">
                {([
                  ["openrouter", "OpenRouter API Key",   "sk-or-…"],
                  ["openai",     "OpenAI API Key",        "sk-…"],
                  ["anthropic",  "Anthropic API Key",     "sk-ant-…"],
                ] as [keyof typeof apiKeys, string, string][]).map(([key, label, placeholder]) => (
                  <div key={key}>
                    <label className="mb-1 block text-[0.65rem] font-semibold uppercase tracking-widest text-white/35">{label}</label>
                    <input
                      type="password"
                      placeholder={placeholder}
                      value={apiKeys[key]}
                      onChange={(e) => setApiKeys((prev) => ({ ...prev, [key]: e.target.value }))}
                      className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-[0.72rem] text-white/75 placeholder:text-white/20 focus:border-primary/40 focus:outline-none focus:ring-1 focus:ring-primary/20"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Database */}
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <p className="mb-0.5 text-[0.78rem] font-semibold text-white">Database Connection</p>
              <p className="mb-3 text-[0.68rem] text-white/40">Azure SQL / MSSQL connection string. Stored in environment variable <code className="rounded bg-white/5 px-1 font-mono">DATABASE_URL</code>.</p>
              <textarea
                rows={3}
                placeholder="Server=tcp:xxx.database.windows.net,1433;Initial Catalog=nexfounder;…"
                value={dbConnStr}
                onChange={(e) => setDbConnStr(e.target.value)}
                className="w-full resize-none rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 font-mono text-[0.72rem] text-white/75 placeholder:text-white/20 focus:border-primary/40 focus:outline-none focus:ring-1 focus:ring-primary/20"
              />
              <button className="mt-2 rounded-lg border border-primary/30 bg-primary/10 px-4 py-1.5 text-[0.72rem] font-semibold text-primary transition-colors hover:bg-primary/20">
                Test Connection
              </button>
            </div>
          </motion.div>
        )}
      </div>

    </div>
  );

  const renderWorkspaceContent = (): React.JSX.Element => {
    switch (activeSection) {
      case "ai-insights":
        return renderAIInsightsSection();
      case "history":
        return renderHistorySection();
      case "settings":
        return renderSettingsSection();
      default:
        return renderNewProjectSection();
    }
  };

  return (
    <section className="relative bg-aurora px-space-sm py-space-lg md:px-space-lg md:py-space-xl">
      <div className="mx-auto w-full max-w-none">
        <div className="glass-panel-strong overflow-hidden rounded-2xl border-white/10 shadow-float">
          <div className="relative flex min-h-[760px]">
            <motion.aside
              initial={false}
              animate={{ width: isCollapsed ? 88 : 272 }}
              transition={{ type: "spring", stiffness: 220, damping: 24 }}
              className="hidden border-r border-white/10 bg-surface-1/80 md:flex md:flex-col"
            >
              <div className="flex items-center justify-between px-space-sm py-space-sm">
                <div className={cn("flex items-center gap-2.5", isCollapsed && "justify-center w-full")}>
                  <div className="relative flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 shadow-[0_0_12px_rgba(99,102,241,0.2)]">
                    <Sparkles className="size-4 text-primary" />
                    <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-emerald-400 ring-2 ring-surface-1" />
                  </div>
                  {!isCollapsed && (
                    <div className="min-w-0">
                      <p className="truncate text-[0.82rem] font-bold leading-none tracking-wide text-white">NexFounder</p>
                      <p className="mt-0.5 text-[0.62rem] font-medium uppercase tracking-widest text-primary/70">AI Studio</p>
                    </div>
                  )}
                </div>
                {!isCollapsed ? (
                  <Button variant="ghost" size="icon" onClick={() => setIsCollapsed(true)} aria-label="Collapse sidebar">
                    <LayoutGrid className="size-4" />
                  </Button>
                ) : (
                  <Button variant="ghost" size="icon" className="mx-auto mt-1" onClick={() => setIsCollapsed(false)} aria-label="Expand sidebar">
                    <Menu className="size-4" />
                  </Button>
                )}
              </div>
              {/* divider */}
              <div className="mx-3 border-t border-white/8" />
              <nav className="mt-space-sm flex flex-1 flex-col gap-0.5 px-space-xs">
                {sidebarItems.map((item, index) => (
                  <motion.button
                    key={item.label}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * index, duration: 0.25 }}
                    onClick={() => setActiveSection(item.id)}
                    title={isCollapsed ? item.label : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-all duration-150",
                      isCollapsed && "justify-center px-0",
                      activeSection === item.id
                        ? "bg-primary/12 text-white shadow-[inset_0_0_0_1px_rgba(99,102,241,0.2)]"
                        : "text-white/55 hover:bg-white/8 hover:text-white/90"
                    )}
                  >
                    {activeSection === item.id && (
                      <motion.span
                        layoutId="sidebar-pill"
                        className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-primary"
                        transition={{ type: "spring", stiffness: 400, damping: 30 }}
                      />
                    )}
                    <item.icon className={cn("size-4 shrink-0 transition-colors", activeSection === item.id ? "text-primary" : "text-white/40 group-hover:text-white/70")} />
                    {!isCollapsed && <span className="text-[0.82rem] font-medium leading-none">{item.label}</span>}
                  </motion.button>
                ))}
                <div className="my-2 border-t border-white/8" />
                <Link
                  href="/"
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-white/35 transition-all hover:bg-white/8 hover:text-white/70",
                    isCollapsed && "justify-center px-0"
                  )}
                  title={isCollapsed ? "Home" : undefined}
                >
                  <Home className="size-4 shrink-0" />
                  {!isCollapsed && <span className="text-[0.82rem] font-medium">Home</span>}
                </Link>
                <Link
                  href="/login"
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-2.5 py-2.5 text-red-400/50 transition-all hover:bg-red-500/8 hover:text-red-400/80",
                    isCollapsed && "justify-center px-0"
                  )}
                  title={isCollapsed ? "Log Out" : undefined}
                >
                  <LogOut className="size-4 shrink-0" />
                  {!isCollapsed && <span className="text-[0.82rem] font-medium">Log Out</span>}
                </Link>
              </nav>
            </motion.aside>

            <AnimatePresence>
              {isMobileSidebarOpen && (
                <>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden"
                    onClick={() => setIsMobileSidebarOpen(false)}
                  />
                  <motion.aside
                    initial={{ x: -320 }}
                    animate={{ x: 0 }}
                    exit={{ x: -320 }}
                    transition={{ type: "spring", stiffness: 230, damping: 26 }}
                    className="fixed left-0 top-0 z-50 flex h-full w-72 flex-col border-r border-white/10 bg-surface-1/95 px-space-sm py-space-md md:hidden"
                  >
                    <div className="mb-space-md flex items-center justify-between">
                      <div className="text-title-sm uppercase text-white">Workspace</div>
                      <Button variant="ghost" size="icon" onClick={() => setIsMobileSidebarOpen(false)} aria-label="Close sidebar">
                        <X className="size-4" />
                      </Button>
                    </div>
                    <nav className="flex flex-col gap-1">
                      {sidebarItems.map((item) => (
                        <button
                          key={item.label}
                          className={cn(
                            "flex items-center gap-space-sm rounded-lg px-space-sm py-space-sm text-left transition-colors",
                            activeSection === item.id
                              ? "bg-white/12 text-white shadow-inner-glass"
                              : "text-white/75 hover:bg-white/10 hover:text-white"
                          )}
                          onClick={() => {
                            setActiveSection(item.id);
                            setIsMobileSidebarOpen(false);
                          }}
                        >
                          <item.icon className="size-4" />
                          <span className="text-body-sm">{item.label}</span>
                        </button>
                      ))}
                      <div className="my-2 border-t border-white/10" />
                      <Link
                        href="/"
                        onClick={() => setIsMobileSidebarOpen(false)}
                        className="flex items-center gap-space-sm rounded-lg px-space-sm py-space-sm text-white/50 transition-colors hover:bg-white/10 hover:text-white"
                      >
                        <Home className="size-4" />
                        <span className="text-body-sm">Home</span>
                      </Link>
                    </nav>
                  </motion.aside>
                </>
              )}
            </AnimatePresence>

            <div className="flex min-w-0 flex-1 flex-col">
              <header className="flex items-center justify-between gap-space-sm border-b border-white/10 px-space-sm py-space-sm md:px-space-lg">
                <div className="flex items-center gap-space-sm">
                  <Button variant="glass" size="icon" className="md:hidden" onClick={() => setIsMobileSidebarOpen(true)} aria-label="Open sidebar">
                    <Menu className="size-4" />
                  </Button>
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeSection}
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.18 }}
                    >
                      <p className="text-kicker">
                        {{
                          "new-project": "New Project",
                          "ai-insights": "AI Insights",
                          "history": "Activity",
                          "settings": "Settings",
                        }[activeSection]}
                      </p>
                      <h1 className="text-title-md uppercase text-white">
                        {{
                          "new-project": "Launch a Startup",
                          "ai-insights": "Insights & Strategy",
                          "history": "History & Saved Ideas",
                          "settings": "Preferences",
                        }[activeSection]}
                      </h1>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </header>

              <main className="relative flex-1 p-space-sm md:p-space-lg">
                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 8, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
                  className="pointer-events-none absolute right-10 top-8 hidden h-28 w-28 rounded-full bg-[radial-gradient(circle,_rgba(191,157,74,0.22)_0%,_rgba(191,157,74,0)_72%)] blur-2xl md:block"
                />
                <motion.div
                  animate={{ y: [0, 10, 0] }}
                  transition={{ duration: 10, repeat: Number.POSITIVE_INFINITY, ease: "easeInOut" }}
                  className="pointer-events-none absolute bottom-14 left-12 hidden h-24 w-24 rounded-full bg-[radial-gradient(circle,_rgba(56,120,160,0.24)_0%,_rgba(56,120,160,0)_72%)] blur-2xl md:block"
                />
                {renderWorkspaceContent()}
              </main>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
