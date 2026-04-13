import { describe, expect, it } from "vitest";

import { extractToolInvocations } from "../src/parser/extractToolInvocations.js";

describe("extractToolInvocations", () => {
  it("parses a single tool invocation", () => {
    const invocations = extractToolInvocations('tool: read_file({"filename":"README.md"})');

    expect(invocations).toEqual([
      {
        toolName: "read_file",
        args: { filename: "README.md" },
        rawLine: 'tool: read_file({"filename":"README.md"})',
      },
    ]);
  });

  it("parses multiple tool invocations and ignores prose", () => {
    const invocations = extractToolInvocations(
      [
        'tool: list_files({"path":"."})',
        "This line should be ignored.",
        'tool: read_file({"filename":"README.md"})',
      ].join("\n"),
    );

    expect(invocations).toHaveLength(2);
    expect(invocations[0]?.toolName).toBe("list_files");
    expect(invocations[1]?.toolName).toBe("read_file");
  });

  it("parses multiple inline tool invocations before trailing prose", () => {
    const invocations = extractToolInvocations(
      [
        'tool: list_files({"path":"."})tool: read_file({"filename":"README.md"})',
        "This looks like a small harness project.",
      ].join("\n\n"),
    );

    expect(invocations).toEqual([
      {
        toolName: "list_files",
        args: { path: "." },
        rawLine: 'tool: list_files({"path":"."})',
      },
      {
        toolName: "read_file",
        args: { filename: "README.md" },
        rawLine: 'tool: read_file({"filename":"README.md"})',
      },
    ]);
  });

  it("does not stop early when a JSON string contains a closing parenthesis", () => {
    const toolCall = String.raw`tool: edit_file({"path":"main.ts","old_str":"","new_str":"console.log(\"hello)\");"})`;
    const invocations = extractToolInvocations(toolCall);

    expect(invocations).toEqual([
      {
        toolName: "edit_file",
        args: {
          path: "main.ts",
          old_str: "",
          new_str: 'console.log("hello)");',
        },
        rawLine: toolCall,
      },
    ]);
  });

  it("ignores malformed JSON", () => {
    const invocations = extractToolInvocations('tool: read_file({filename:"README.md"})');

    expect(invocations).toEqual([]);
  });

  it("ignores non-object JSON payloads", () => {
    const invocations = extractToolInvocations("tool: list_files([])");

    expect(invocations).toEqual([]);
  });
});
