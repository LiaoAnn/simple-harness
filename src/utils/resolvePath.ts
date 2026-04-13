import { mkdir } from "node:fs/promises";
import { dirname, isAbsolute, resolve } from "node:path";

export function resolvePath(baseDir: string, pathString: string): string {
  if (isAbsolute(pathString)) {
    return resolve(pathString);
  }

  return resolve(baseDir, pathString);
}

export async function ensureParentDirectory(filePath: string): Promise<void> {
  await mkdir(dirname(filePath), { recursive: true });
}
