import type {
  ExecutionPlanGenerationInput,
  MarketingStrategyInput,
  RoadmapGenerationInput,
  StartupGenerationInput,
  TechStackRecommendationInput,
  ValidationScoringInput,
} from "@/lib/ai/schemas";
import { buildTaskUserPrompt } from "@/lib/ai/prompt-engineering/templates";
import type { PromptBundle, PromptTask } from "@/lib/ai/prompt-engineering/types";

type PromptInputMap = {
  "startup-generator": StartupGenerationInput;
  "roadmap-planner": RoadmapGenerationInput;
  "validation-engine": ValidationScoringInput;
  "tech-stack-recommender": TechStackRecommendationInput;
  "marketing-strategist": MarketingStrategyInput;
  "execution-planner": ExecutionPlanGenerationInput;
};

type PromptOptions = {
  chainContext?: string;
};

type PromptDefinition<TInput> = {
  systemPrompt: string;
  outputContract: string;
  buildInputFields: (input: TInput) => Record<string, string | number | boolean>;
  objective: string;
  notes?: string[];
};

const definitions: { [K in PromptTask]: PromptDefinition<PromptInputMap[K]> } = {
  "startup-generator": {
    systemPrompt: "You are a startup ideation strategist for premium SaaS businesses.",
    objective: "Generate one high-quality startup concept aligned to the user profile.",
    outputContract:
      '{"startupName":string,"oneLiner":string,"problem":string,"solution":string,"businessModel":string,"mvpFeatures":string[],"revenuePotential":"low"|"medium"|"high"}',
    buildInputFields: (input) => ({
      interests: input.interests,
      skills: input.skills,
      audience: input.audience,
      budgetUSD: input.budget,
      experienceLevel: input.experienceLevel,
    }),
  },
  "roadmap-planner": {
    systemPrompt: "You are a product roadmap strategist focused on execution clarity.",
    objective: "Create a practical phased roadmap with measurable deliverables.",
    outputContract:
      '{"phases":[{"phase":string,"durationWeeks":number,"goals":string[],"deliverables":string[]}],"keyRisks":string[]}',
    buildInputFields: (input) => ({
      startupIdea: input.startupIdea,
      targetAudience: input.targetAudience,
      timelineWeeks: input.timelineWeeks,
      budgetUSD: input.budget,
    }),
  },
  "validation-engine": {
    systemPrompt: "You are a startup validation analyst and market scoring specialist.",
    objective: "Score startup viability and provide concise improvement recommendations.",
    outputContract:
      '{"overallScore":number,"marketDemand":number,"differentiation":number,"feasibility":number,"monetization":number,"verdict":"weak"|"promising"|"strong","recommendations":string[]}',
    buildInputFields: (input) => ({
      startupIdea: input.startupIdea,
      audience: input.audience,
      differentiator: input.differentiator,
    }),
  },
  "tech-stack-recommender": {
    systemPrompt: "You are a CTO advisor for early-stage AI and SaaS startups.",
    objective: "Recommend a production-ready tech stack based on product constraints.",
    outputContract:
      '{"frontend":string[],"backend":string[],"database":string[],"infrastructure":string[],"aiTools":string[],"justification":string}',
    buildInputFields: (input) => ({
      startupIdea: input.startupIdea,
      budgetTier: input.budgetTier,
      teamExperience: input.teamExperience,
      preferredCloud: input.preferredCloud,
      scaleExpectation: input.scaleExpectation,
    }),
  },
  "marketing-strategist": {
    systemPrompt: "You are a B2B SaaS growth strategist with GTM specialization.",
    objective: "Produce a lean, budget-aware marketing strategy with clear channels and KPIs.",
    outputContract:
      '{"positioning":string,"channels":[{"channel":string,"strategy":string,"budgetAllocationPercent":number}],"campaignIdeas":string[],"kpis":string[]}',
    buildInputFields: (input) => ({
      startupIdea: input.startupIdea,
      audience: input.audience,
      budgetUSD: input.budget,
      channels: input.channels.join(", "),
    }),
    notes: ["Ensure budgetAllocationPercent totals 100."],
  },
  "execution-planner": {
    systemPrompt: "You are a startup execution coach who turns ideas into actionable day-by-day plans.",
    objective: "Create a detailed execution plan with phases, prioritised tasks, success metrics, first-week focus, and risk flags.",
    outputContract:
      '{"phases":[{"phase":string,"objective":string,"tasks":[{"title":string,"estimateDays":number,"priority":"low"|"medium"|"high","expectedOutcome":string}]}],"successMetrics":string[],"firstWeekFocus":string[],"risks":string[]}',
    buildInputFields: (input) => ({
      startupName: input.startupName,
      oneLiner: input.oneLiner,
      targetAudience: input.audience,
      budgetUSD: input.budget,
      experienceLevel: input.experienceLevel,
      mvpFeatures: input.mvpFeatures.join(", "),
    }),
    notes: [
      "estimateDays must be a positive integer.",
      "priority must be exactly \"low\", \"medium\", or \"high\".",
      "Include at least 3 phases and 2 tasks per phase.",
    ],
  },
};

export function createPromptBundle<TTask extends PromptTask>(
  task: TTask,
  input: PromptInputMap[TTask],
  options?: PromptOptions
): PromptBundle {
  const definition = definitions[task] as PromptDefinition<PromptInputMap[TTask]>;

  const userPrompt = buildTaskUserPrompt({
    objective: definition.objective,
    inputFields: definition.buildInputFields(input),
    outputContract: definition.outputContract,
    chainContext: options?.chainContext,
    notes: definition.notes,
  });

  return {
    task,
    outputContract: definition.outputContract,
    messages: [
      {
        role: "system",
        content: definition.systemPrompt,
      },
      {
        role: "user",
        content: userPrompt,
      },
    ],
  };
}
