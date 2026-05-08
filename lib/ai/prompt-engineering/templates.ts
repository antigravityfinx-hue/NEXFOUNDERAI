type PromptTemplateInput = {
  objective: string;
  inputFields: Record<string, string | number | boolean>;
  outputContract: string;
  chainContext?: string;
  notes?: string[];
};

function section(title: string, body: string): string {
  return `${title}\n${body}`;
}

function renderInputFields(inputFields: PromptTemplateInput["inputFields"]): string {
  return Object.entries(inputFields)
    .map(([key, value]) => `- ${key}: ${String(value)}`)
    .join("\n");
}

export function buildJsonOutputContract(contract: string): string {
  return [
    "Return only valid JSON.",
    "Do not use markdown.",
    "Do not include explanations before or after JSON.",
    "Use double-quoted keys and strings.",
    "Do not include trailing commas.",
    `JSON contract: ${contract}`,
  ].join("\n");
}

export function buildTaskUserPrompt(input: PromptTemplateInput): string {
  const blocks = [
    section("Objective:", input.objective),
    section("Input:", renderInputFields(input.inputFields)),
    section("Output Rules:", buildJsonOutputContract(input.outputContract)),
  ];

  if (input.chainContext) {
    blocks.push(section("Chained Context:", input.chainContext));
  }

  if (input.notes?.length) {
    blocks.push(section("Notes:", input.notes.map((item) => `- ${item}`).join("\n")));
  }

  return blocks.join("\n\n");
}
