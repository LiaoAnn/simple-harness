import { describe, expect, it } from "vitest";
import { z } from "zod";

import { buildSystemPrompt } from "../src/prompts/buildSystemPrompt.js";
import type { AnyToolDescriptor } from "../src/tools/types.js";

const fakeTools: AnyToolDescriptor[] = [
  {
    name: "read_file",
    description: "Reads a file.",
    inputDescription: '{"filename":"string"}',
    schema: z.object({
      filename: z.string(),
    }),
    async execute() {
      return null;
    },
  },
];

describe("buildSystemPrompt", () => {
  it("tells the model that a normal text response ends the turn", () => {
    const prompt = buildSystemPrompt(fakeTools, "/workspace");

    expect(prompt).toContain("A normal text response ends the current turn.");
    expect(prompt).toContain(
      "Work autonomously until the user's request is fully complete before you send a normal text response.",
    );
    expect(prompt).toContain(
      "If the user asks for repeated or batched work, complete the whole batch in the same turn",
    );
  });
});
