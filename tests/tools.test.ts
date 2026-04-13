import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createToolRegistry } from "../src/tools/toolRegistry.js";

describe("toolRegistry", () => {
  let workspaceDir = "";

  beforeEach(async () => {
    workspaceDir = await mkdtemp(join(tmpdir(), "simple-harness-"));
  });

  afterEach(async () => {
    if (workspaceDir) {
      await rm(workspaceDir, { recursive: true, force: true });
    }
  });

  it("reads a file from the workspace", async () => {
    const registry = createToolRegistry({ baseDir: workspaceDir });
    const filePath = join(workspaceDir, "notes.txt");

    await writeFile(filePath, "hello world", "utf8");

    const result = await registry.execute({
      toolName: "read_file",
      args: { filename: "notes.txt" },
      rawLine: 'tool: read_file({"filename":"notes.txt"})',
    });

    expect(result).toEqual({
      ok: true,
      toolName: "read_file",
      data: {
        file_path: filePath,
        content: "hello world",
      },
    });
  });

  it("lists files in a directory", async () => {
    const registry = createToolRegistry({ baseDir: workspaceDir });

    await writeFile(join(workspaceDir, "a.txt"), "a", "utf8");
    await writeFile(join(workspaceDir, "b.txt"), "b", "utf8");

    const result = await registry.execute({
      toolName: "list_files",
      args: { path: "." },
      rawLine: 'tool: list_files({"path":"."})',
    });

    expect(result).toEqual({
      ok: true,
      toolName: "list_files",
      data: {
        path: workspaceDir,
        files: [
          { filename: "a.txt", type: "file" },
          { filename: "b.txt", type: "file" },
        ],
      },
    });
  });

  it("creates a file when old_str is empty", async () => {
    const registry = createToolRegistry({ baseDir: workspaceDir });
    const filePath = join(workspaceDir, "hello.ts");

    const result = await registry.execute({
      toolName: "edit_file",
      args: {
        path: "hello.ts",
        old_str: "",
        new_str: "export const hello = 'world';\n",
      },
      rawLine:
        'tool: edit_file({"path":"hello.ts","old_str":"","new_str":"export const hello = \'world\';\\n"})',
    });

    expect(result).toEqual({
      ok: true,
      toolName: "edit_file",
      data: {
        path: filePath,
        action: "created_file",
      },
    });
    expect(await readFile(filePath, "utf8")).toBe("export const hello = 'world';\n");
  });

  it("replaces the first matching string in a file", async () => {
    const registry = createToolRegistry({ baseDir: workspaceDir });
    const filePath = join(workspaceDir, "hello.txt");

    await writeFile(filePath, "alpha beta beta", "utf8");

    const result = await registry.execute({
      toolName: "edit_file",
      args: {
        path: "hello.txt",
        old_str: "beta",
        new_str: "gamma",
      },
      rawLine: 'tool: edit_file({"path":"hello.txt","old_str":"beta","new_str":"gamma"})',
    });

    expect(result).toEqual({
      ok: true,
      toolName: "edit_file",
      data: {
        path: filePath,
        action: "edited",
      },
    });
    expect(await readFile(filePath, "utf8")).toBe("alpha gamma beta");
  });

  it("returns a structured miss when old_str does not exist", async () => {
    const registry = createToolRegistry({ baseDir: workspaceDir });
    const filePath = join(workspaceDir, "hello.txt");

    await writeFile(filePath, "alpha beta", "utf8");

    const result = await registry.execute({
      toolName: "edit_file",
      args: {
        path: "hello.txt",
        old_str: "delta",
        new_str: "gamma",
      },
      rawLine: 'tool: edit_file({"path":"hello.txt","old_str":"delta","new_str":"gamma"})',
    });

    expect(result).toEqual({
      ok: true,
      toolName: "edit_file",
      data: {
        path: filePath,
        action: "old_str_not_found",
      },
    });
    expect(await readFile(filePath, "utf8")).toBe("alpha beta");
  });

  it("runs a bash command in the workspace", async () => {
    const registry = createToolRegistry({ baseDir: workspaceDir });

    const result = await registry.execute({
      toolName: "bash",
      args: {
        command: "printf 'hello from bash'",
      },
      rawLine: 'tool: bash({"command":"printf \'hello from bash\'"})',
    });

    expect(result).toEqual({
      ok: true,
      toolName: "bash",
      data: {
        command: "printf 'hello from bash'",
        cwd: workspaceDir,
        stdout: "hello from bash",
        stderr: "",
        exit_code: 0,
        signal: null,
        timed_out: false,
      },
    });
  });

  it("returns stderr and exit code for a failing bash command", async () => {
    const registry = createToolRegistry({ baseDir: workspaceDir });

    const result = await registry.execute({
      toolName: "bash",
      args: {
        command: "echo boom 1>&2; exit 3",
      },
      rawLine: 'tool: bash({"command":"echo boom 1>&2; exit 3"})',
    });

    expect(result).toEqual({
      ok: true,
      toolName: "bash",
      data: {
        command: "echo boom 1>&2; exit 3",
        cwd: workspaceDir,
        stdout: "",
        stderr: "boom\n",
        exit_code: 3,
        signal: null,
        timed_out: false,
        error_code: null,
      },
    });
  });
});
