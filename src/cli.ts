import { runInteractiveAgentLoop } from "./agent/runAgentLoop.js";
import { getHarnessConfig } from "./config.js";
import { OpenAICompatibleClient } from "./llm/openaiCompatibleClient.js";
import { buildSystemPrompt } from "./prompts/buildSystemPrompt.js";
import { createToolRegistry } from "./tools/toolRegistry.js";

async function main(): Promise<void> {
  const config = getHarnessConfig();
  const toolRegistry = createToolRegistry({ baseDir: config.baseDir });
  const systemPrompt = buildSystemPrompt(toolRegistry.tools, config.baseDir);
  const llmClient = new OpenAICompatibleClient(config.llm);

  await runInteractiveAgentLoop({
    systemPrompt,
    llmClient,
    toolRegistry,
    ...(config.maxIterations === undefined ? {} : { maxIterations: config.maxIterations }),
  });
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : "Unknown startup error.";
  console.error(message);
  process.exitCode = 1;
});
