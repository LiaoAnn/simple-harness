import { type ExecException, exec } from "node:child_process";
import { promisify } from "node:util";

import { z } from "zod";

import { resolvePath } from "../utils/resolvePath.js";
import type { ToolContext, ToolDescriptor } from "./types.js";

const DEFAULT_TIMEOUT_MS = 15_000;
const MAX_OUTPUT_CHARS = 8_000;
const execAsync = promisify(exec);

const bashToolSchema = z.object({
  command: z.string().min(1),
  cwd: z.string().min(1).optional(),
  timeout_ms: z.number().int().positive().max(300_000).optional(),
});

export function createBashTool(context: ToolContext): ToolDescriptor<typeof bashToolSchema> {
  return {
    name: "bash",
    description:
      "Runs a shell command with /bin/bash in the current project and returns stdout, stderr, exit code, and timeout information.",
    inputDescription: '{"command":"string","cwd":"string?","timeout_ms":15000?}',
    schema: bashToolSchema,
    async execute(args) {
      const workingDirectory = args.cwd ? resolvePath(context.baseDir, args.cwd) : context.baseDir;
      const timeoutMs = args.timeout_ms ?? DEFAULT_TIMEOUT_MS;

      try {
        const { stdout, stderr } = await execAsync(args.command, {
          cwd: workingDirectory,
          env: process.env,
          maxBuffer: 1024 * 1024,
          shell: "/bin/bash",
          timeout: timeoutMs,
        });

        return {
          command: args.command,
          cwd: workingDirectory,
          stdout: truncateOutput(stdout),
          stderr: truncateOutput(stderr),
          exit_code: 0,
          signal: null,
          timed_out: false,
        };
      } catch (error) {
        if (!isExecException(error)) {
          throw error;
        }

        return {
          command: args.command,
          cwd: workingDirectory,
          stdout: truncateOutput(error.stdout ?? ""),
          stderr: truncateOutput(error.stderr ?? ""),
          exit_code: typeof error.code === "number" ? error.code : null,
          signal: error.signal ?? null,
          timed_out: Boolean(error.killed),
          error_code: typeof error.code === "string" ? error.code : null,
        };
      }
    },
  };
}

function truncateOutput(output: string): string {
  if (output.length <= MAX_OUTPUT_CHARS) {
    return output;
  }

  return `${output.slice(0, MAX_OUTPUT_CHARS)}\n...[truncated]`;
}

function isExecException(error: unknown): error is ExecException & {
  stdout?: string;
  stderr?: string;
} {
  return error instanceof Error;
}
