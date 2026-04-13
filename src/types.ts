export type ConversationRole = "system" | "user" | "assistant";

export interface ConversationMessage {
  role: ConversationRole;
  content: string;
}

export interface ParsedToolInvocation {
  toolName: string;
  args: Record<string, unknown>;
  rawLine: string;
}

export interface ListedFile {
  filename: string;
  type: "file" | "dir";
}

export interface ToolSuccessResult {
  ok: true;
  toolName: string;
  data: unknown;
}

export interface ToolFailureResult {
  ok: false;
  toolName: string;
  error: string;
  issues?: unknown;
}

export type ToolExecutionResult = ToolSuccessResult | ToolFailureResult;

export interface LlmClient {
  generateReply(conversation: ConversationMessage[]): Promise<string>;
}

export interface LlmConfig {
  apiKey: string;
  baseURL?: string;
  model: string;
}

export interface HarnessConfig {
  baseDir: string;
  maxIterations: number | undefined;
  llm: LlmConfig;
}
