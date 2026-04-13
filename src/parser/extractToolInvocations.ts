import type { ParsedToolInvocation } from "../types.js";

const TOOL_PREFIX = "tool:";

export function extractToolInvocations(text: string): ParsedToolInvocation[] {
  const invocations: ParsedToolInvocation[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    const prefixIndex = text.indexOf(TOOL_PREFIX, cursor);

    if (prefixIndex === -1) {
      break;
    }

    const parsedInvocation = parseInvocationAt(text, prefixIndex);

    if (!parsedInvocation) {
      cursor = prefixIndex + TOOL_PREFIX.length;
      continue;
    }

    invocations.push(parsedInvocation.invocation);
    cursor = parsedInvocation.nextIndex;
  }

  return invocations;
}

interface ParsedInvocationAtResult {
  invocation: ParsedToolInvocation;
  nextIndex: number;
}

function parseInvocationAt(text: string, prefixIndex: number): ParsedInvocationAtResult | null {
  let cursor = skipWhitespace(text, prefixIndex + TOOL_PREFIX.length);
  const toolNameStart = cursor;

  while (cursor < text.length && isToolNameCharacter(text[cursor])) {
    cursor += 1;
  }

  if (cursor === toolNameStart) {
    return null;
  }

  const toolName = text.slice(toolNameStart, cursor);
  cursor = skipWhitespace(text, cursor);

  if (text[cursor] !== "(") {
    return null;
  }

  const jsonStart = cursor + 1;
  const closeParenIndex = findInvocationCloseParen(text, jsonStart);

  if (closeParenIndex === -1) {
    return null;
  }

  const jsonString = text.slice(jsonStart, closeParenIndex).trim();

  try {
    const args = JSON.parse(jsonString);

    if (!isPlainObject(args)) {
      return null;
    }

    return {
      invocation: {
        toolName,
        args,
        rawLine: text.slice(prefixIndex, closeParenIndex + 1),
      },
      nextIndex: closeParenIndex + 1,
    };
  } catch {
    return null;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function skipWhitespace(text: string, startIndex: number): number {
  let cursor = startIndex;

  while (cursor < text.length && /\s/u.test(text[cursor] ?? "")) {
    cursor += 1;
  }

  return cursor;
}

function isToolNameCharacter(character: string | undefined): boolean {
  return character !== undefined && /[a-z0-9_]/iu.test(character);
}

function findInvocationCloseParen(text: string, startIndex: number): number {
  let inString = false;
  let isEscaped = false;

  for (let cursor = startIndex; cursor < text.length; cursor += 1) {
    const character = text[cursor] ?? "";

    if (inString) {
      if (isEscaped) {
        isEscaped = false;
        continue;
      }

      if (character === "\\") {
        isEscaped = true;
        continue;
      }

      if (character === '"') {
        inString = false;
      }

      continue;
    }

    if (character === '"') {
      inString = true;
      continue;
    }

    if (character === ")") {
      return cursor;
    }
  }

  return -1;
}
