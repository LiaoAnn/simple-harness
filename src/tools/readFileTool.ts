import { readFile } from "node:fs/promises";

import { z } from "zod";

import { resolvePath } from "../utils/resolvePath.js";
import type { ToolContext, ToolDescriptor } from "./types.js";

const readFileSchema = z.object({
  filename: z.string().min(1),
});

export function createReadFileTool(context: ToolContext): ToolDescriptor<typeof readFileSchema> {
  return {
    name: "read_file",
    description: "Gets the full content of a file provided by the user.",
    inputDescription: '{"filename":"string"}',
    schema: readFileSchema,
    async execute(args) {
      const filePath = resolvePath(context.baseDir, args.filename);
      const content = await readFile(filePath, "utf8");

      return {
        file_path: filePath,
        content,
      };
    },
  };
}
