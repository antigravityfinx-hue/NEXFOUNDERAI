import type { PromptTask } from "@/lib/ai/prompt-engineering/types";

type PromptChainItem = {
  task: PromptTask;
  summary: string;
};

export class PromptChainBuilder {
  private readonly items: PromptChainItem[] = [];

  add(task: PromptTask, summary: string): PromptChainBuilder {
    this.items.push({ task, summary });
    return this;
  }

  toContextString(): string {
    if (this.items.length === 0) {
      return "";
    }

    return this.items
      .map((item, index) => `Step ${index + 1} (${item.task}): ${item.summary}`)
      .join("\n");
  }
}
