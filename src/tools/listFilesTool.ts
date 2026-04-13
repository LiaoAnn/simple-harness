import { readdir } from "node:fs/promises";

import { z } from "zod";

import type { ListedFile } from "../types.js";
import { resolvePath } from "../utils/resolvePath.js";
import type { ToolContext, ToolDescriptor } from "./types.js";

const listFilesSchema = z.object({
  path: z.string().min(1),
});

export function createListFilesTool(context: ToolContext): ToolDescriptor<typeof listFilesSchema> {
  return {
    name: "list_files",
    description: "Lists the files in a directory provided by the user.",
    inputDescription: '{"path":"string"}',
    schema: listFilesSchema,
    async execute(args) {
      const directoryPath = resolvePath(context.baseDir, args.path);
      const files = (await readdir(directoryPath, { withFileTypes: true }))
        .sort((left, right) => left.name.localeCompare(right.name))
        .map<ListedFile>((entry) => ({
          filename: entry.name,
          type: entry.isDirectory() ? "dir" : "file",
        }));

      return {
        path: directoryPath,
        files,
      };
    },
  };
}
