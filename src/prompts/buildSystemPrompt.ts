import type { AnyToolDescriptor } from "../tools/types.js";

export function buildSystemPrompt(tools: AnyToolDescriptor[], baseDir: string): string {
  const toolList = tools
    .map((tool) => {
      return [
        "TOOL",
        "===",
        `Name: ${tool.name}`,
        `Description: ${tool.description}`,
        `Input: ${tool.inputDescription}`,
      ].join("\n");
    })
    .join("\n===============\n");

  return [
    "You are a coding assistant whose goal is to help solve coding tasks inside the current project.",
    `The current working directory is ${baseDir}.`,
    "You can read files, list directories, and edit files by asking the harness to execute tools.",
    "Work autonomously until the user's request is fully complete before you send a normal text response.",
    "A normal text response ends the current turn.",
    "Do not stop after partial progress, and do not ask the user whether you should continue if you can continue now.",
    "If the user asks for repeated or batched work, complete the whole batch in the same turn unless the user explicitly asks for interactive step-by-step confirmation.",
    "",
    "You have access to a series of tools you can execute. Here are the tools you can execute:",
    "",
    toolList,
    "",
    "When you need a tool, respond with tool calls only and nothing else.",
    'Use the format: tool: TOOL_NAME({"key":"value"})',
    "Put exactly one tool call on each line.",
    "If you need multiple tools, output multiple tool-call lines and stop.",
    "Use compact single-line JSON with double quotes.",
    "Do not wrap tool calls in markdown fences.",
    "Do not include explanations before tool calls, between tool calls, or after tool calls.",
    "After receiving a tool_result(...) message, continue the task.",
    "If no tool is needed, respond normally.",
  ].join("\n");
}
