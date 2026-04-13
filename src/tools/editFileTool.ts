import { access, readFile, writeFile } from "node:fs/promises";

import { z } from "zod";

import { ensureParentDirectory, resolvePath } from "../utils/resolvePath.js";
import type { ToolContext, ToolDescriptor } from "./types.js";

const editFileSchema = z.object({
  path: z.string().min(1),
  old_str: z.string(),
  new_str: z.string(),
});

export function createEditFileTool(context: ToolContext): ToolDescriptor<typeof editFileSchema> {
  return {
    name: "edit_file",
    description:
      "Replaces the first occurrence of old_str with new_str. If old_str is empty, create or overwrite the file with new_str.",
    inputDescription: '{"path":"string","old_str":"string","new_str":"string"}',
    schema: editFileSchema,
    async execute(args) {
      const filePath = resolvePath(context.baseDir, args.path);

      if (args.old_str === "") {
        await ensureParentDirectory(filePath);

        const fileExisted = await pathExists(filePath);

        await writeFile(filePath, args.new_str, "utf8");

        return {
          path: filePath,
          action: fileExisted ? "overwritten_file" : "created_file",
        };
      }

      const original = await readFile(filePath, "utf8");

      if (!original.includes(args.old_str)) {
        return {
          path: filePath,
          action: "old_str_not_found",
        };
      }

      const edited = original.replace(args.old_str, args.new_str);
      await writeFile(filePath, edited, "utf8");

      return {
        path: filePath,
        action: "edited",
      };
    },
  };
}

async function pathExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}
