export type PromptTask =
  | "startup-generator"
  | "roadmap-planner"
  | "validation-engine"
  | "tech-stack-recommender"
  | "marketing-strategist"
  | "execution-planner";

export type PromptMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type PromptBundle = {
  task: PromptTask;
  messages: PromptMessage[];
  outputContract: string;
};
