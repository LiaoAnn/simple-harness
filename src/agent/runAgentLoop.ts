import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";

import { extractToolInvocations } from "../parser/extractToolInvocations.js";
import { type ToolRegistry, formatToolResultMessage } from "../tools/toolRegistry.js";
import type {
  ConversationMessage,
  LlmClient,
  ParsedToolInvocation,
  ToolExecutionResult,
} from "../types.js";

const YOU_COLOR = "\u001b[94m";
const ASSISTANT_COLOR = "\u001b[93m";
const TOOL_COLOR = "\u001b[96m";
const ERROR_COLOR = "\u001b[91m";
const RESET_COLOR = "\u001b[0m";

export interface AgentHooks {
  onToolInvocation?(invocation: ParsedToolInvocation): void;
  onToolResult?(result: ToolExecutionResult): void;
  onFinalResponse?(content: string): void;
}

export interface RunAgentTurnOptions {
  conversation: ConversationMessage[];
  llmClient: LlmClient;
  toolRegistry: ToolRegistry;
  maxIterations?: number;
  hooks?: AgentHooks;
}

export interface RunAgentTurnResult {
  finalResponse: string;
  iterations: number;
}

export interface RunInteractiveAgentLoopOptions {
  systemPrompt: string;
  llmClient: LlmClient;
  toolRegistry: ToolRegistry;
  maxIterations?: number;
}

export async function runAgentTurn({
  conversation,
  llmClient,
  toolRegistry,
  maxIterations,
  hooks,
}: RunAgentTurnOptions): Promise<RunAgentTurnResult> {
  let iteration = 0;

  while (true) {
    iteration += 1;

    const assistantResponse = await llmClient.generateReply(conversation);
    const toolInvocations = extractToolInvocations(assistantResponse);

    if (toolInvocations.length === 0) {
      conversation.push({
        role: "assistant",
        content: assistantResponse,
      });

      hooks?.onFinalResponse?.(assistantResponse);

      return {
        finalResponse: assistantResponse,
        iterations: iteration,
      };
    }

    for (const invocation of toolInvocations) {
      hooks?.onToolInvocation?.(invocation);

      const result = await toolRegistry.execute(invocation);

      hooks?.onToolResult?.(result);

      conversation.push({
        role: "user",
        content: formatToolResultMessage(result),
      });
    }

    if (maxIterations !== undefined && iteration >= maxIterations) {
      throw new Error(
        `Agent exceeded the maximum of ${maxIterations} inner-loop iterations without producing a final response.`,
      );
    }
  }
}

export async function runInteractiveAgentLoop({
  systemPrompt,
  llmClient,
  toolRegistry,
  maxIterations,
}: RunInteractiveAgentLoopOptions): Promise<void> {
  const readline = createInterface({
    input: stdin,
    output: stdout,
  });
  const conversation: ConversationMessage[] = [
    {
      role: "system",
      content: systemPrompt,
    },
  ];

  let isClosing = false;

  const closeReadline = (): void => {
    isClosing = true;
    readline.close();
  };

  process.once("SIGINT", closeReadline);

  console.log("simple-harness ready. Press Ctrl+C to exit.");

  try {
    while (!isClosing) {
      let userInput = "";

      try {
        userInput = await readline.question(`${YOU_COLOR}You${RESET_COLOR}: `);
      } catch {
        break;
      }

      const trimmedInput = userInput.trim();

      if (!trimmedInput) {
        continue;
      }

      conversation.push({
        role: "user",
        content: trimmedInput,
      });

      try {
        await runAgentTurn({
          conversation,
          llmClient,
          toolRegistry,
          ...(maxIterations === undefined ? {} : { maxIterations }),
          hooks: {
            onToolInvocation(invocation) {
              console.log(
                `${TOOL_COLOR}Tool${RESET_COLOR}: ${invocation.toolName}(${JSON.stringify(invocation.args)})`,
              );
            },
            onToolResult(result) {
              console.log(`${TOOL_COLOR}Tool result${RESET_COLOR}: ${JSON.stringify(result)}`);
            },
            onFinalResponse(content) {
              console.log(`${ASSISTANT_COLOR}Assistant${RESET_COLOR}: ${content}`);
            },
          },
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown agent error.";
        console.error(`${ERROR_COLOR}Error${RESET_COLOR}: ${message}`);
      }
    }
  } finally {
    process.off("SIGINT", closeReadline);
    readline.close();
  }
}
