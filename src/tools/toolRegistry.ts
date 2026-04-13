import type { ParsedToolInvocation, ToolExecutionResult } from "../types.js";
import { createBashTool } from "./bashTool.js";
import { createEditFileTool } from "./editFileTool.js";
import { createListFilesTool } from "./listFilesTool.js";
import { createReadFileTool } from "./readFileTool.js";
import type { AnyToolDescriptor, ToolContext } from "./types.js";

export interface ToolRegistry {
  tools: AnyToolDescriptor[];
  get(toolName: string): AnyToolDescriptor | undefined;
  execute(invocation: ParsedToolInvocation): Promise<ToolExecutionResult>;
}

export function createToolRegistry(context: ToolContext): ToolRegistry {
  const tools: AnyToolDescriptor[] = [
    createReadFileTool(context),
    createListFilesTool(context),
    createEditFileTool(context),
    createBashTool(context),
  ];
  const toolsByName = new Map<string, AnyToolDescriptor>(tools.map((tool) => [tool.name, tool]));

  return {
    tools,
    get(toolName) {
      return toolsByName.get(toolName);
    },
    async execute(invocation) {
      const tool = toolsByName.get(invocation.toolName);

      if (!tool) {
        return {
          ok: false,
          toolName: invocation.toolName,
          error: `Unknown tool: ${invocation.toolName}`,
        };
      }

      const parsedArgs = tool.schema.safeParse(invocation.args);

      if (!parsedArgs.success) {
        return {
          ok: false,
          toolName: tool.name,
          error: "Invalid tool arguments.",
          issues: parsedArgs.error.flatten(),
        };
      }

      try {
        const data = await tool.execute(parsedArgs.data);

        return {
          ok: true,
          toolName: tool.name,
          data,
        };
      } catch (error) {
        return {
          ok: false,
          toolName: tool.name,
          error: error instanceof Error ? error.message : "Unknown tool execution error.",
        };
      }
    },
  };
}

export function formatToolResultMessage(result: ToolExecutionResult): string {
  return `tool_result(${JSON.stringify(result)})`;
}
