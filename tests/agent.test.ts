import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { runAgentTurn } from "../src/agent/runAgentLoop.js";
import { createToolRegistry } from "../src/tools/toolRegistry.js";
import type { ConversationMessage, LlmClient } from "../src/types.js";

class MockLlmClient implements LlmClient {
  private readonly responses: string[];
  private currentIndex = 0;

  constructor(responses: string[]) {
    this.responses = responses;
  }

  async generateReply(_conversation: ConversationMessage[]): Promise<string> {
    const response = this.responses[this.currentIndex];

    if (!response) {
      throw new Error("Mock LLM ran out of scripted responses.");
    }

    this.currentIndex += 1;
    return response;
  }
}

describe("runAgentTurn", () => {
  let workspaceDir = "";

  beforeEach(async () => {
    workspaceDir = await mkdtemp(join(tmpdir(), "simple-harness-agent-"));
  });

  afterEach(async () => {
    if (workspaceDir) {
      await rm(workspaceDir, { recursive: true, force: true });
    }
  });

  it("feeds tool results back into the conversation until a final response appears", async () => {
    const filePath = join(workspaceDir, "hello.txt");

    await writeFile(filePath, "hello", "utf8");

    const conversation: ConversationMessage[] = [
      {
        role: "system",
        content: "system prompt",
      },
      {
        role: "user",
        content: "Update hello.txt",
      },
    ];
    const llmClient = new MockLlmClient([
      'tool: read_file({"filename":"hello.txt"})',
      'tool: edit_file({"path":"hello.txt","old_str":"hello","new_str":"hello world"})',
      "Updated hello.txt.",
    ]);
    const toolRegistry = createToolRegistry({ baseDir: workspaceDir });

    const result = await runAgentTurn({
      conversation,
      llmClient,
      toolRegistry,
      maxIterations: 5,
    });

    expect(result.finalResponse).toBe("Updated hello.txt.");
    expect(await readFile(filePath, "utf8")).toBe("hello world");
    expect(
      conversation.filter((message) => message.content.startsWith("tool_result(")),
    ).toHaveLength(2);
  });

  it("executes multiple tool calls from a single assistant response", async () => {
    const filePath = join(workspaceDir, "README.md");

    await writeFile(filePath, "# simple-harness\n", "utf8");

    const conversation: ConversationMessage[] = [
      {
        role: "system",
        content: "system prompt",
      },
      {
        role: "user",
        content: "what's this project to do?",
      },
    ];
    const llmClient = new MockLlmClient([
      'tool: list_files({"path":"."})tool: read_file({"filename":"README.md"})\n\nThis looks like a small harness project.',
      "It is a small coding-agent harness project.",
    ]);
    const toolRegistry = createToolRegistry({ baseDir: workspaceDir });

    const result = await runAgentTurn({
      conversation,
      llmClient,
      toolRegistry,
      maxIterations: 5,
    });

    expect(result.finalResponse).toBe("It is a small coding-agent harness project.");
    expect(
      conversation.filter((message) => message.content.startsWith("tool_result(")),
    ).toHaveLength(2);
    expect(
      conversation.some(
        (message) =>
          message.role === "assistant" &&
          message.content.includes("tool: list_files") &&
          message.content.includes("This looks like a small harness project."),
      ),
    ).toBe(false);
  });

  it("lets the llm decide when to stop when no max iteration cap is provided", async () => {
    const conversation: ConversationMessage[] = [
      {
        role: "system",
        content: "system prompt",
      },
      {
        role: "user",
        content: "Say hi",
      },
    ];
    const llmClient = new MockLlmClient(["Hello there."]);
    const toolRegistry = createToolRegistry({ baseDir: workspaceDir });

    const result = await runAgentTurn({
      conversation,
      llmClient,
      toolRegistry,
    });

    expect(result).toEqual({
      finalResponse: "Hello there.",
      iterations: 1,
    });
  });
});
