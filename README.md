# simple-harness

This repository is a TypeScript + Node.js implementation of the ideas in Mihai Eric's article The Emperor Has No Clothes: How to Code Claude Code in 200 Lines of Code.

The project keeps the same core architecture as the article:

- a small set of local tools
- a system prompt that teaches the model how to call those tools
- a parser for text-based tool invocations
- an inner loop that executes tools and feeds tool results back to the model
- an outer loop that acts as a CLI harness

This version uses:

- pnpm for package management
- TypeScript in strict mode
- Node.js built-ins for the CLI and filesystem work
- Zod for runtime argument validation
- a generic OpenAI-compatible chat completions client

## Project Layout

```text
src/
	agent/      Agent loop and CLI orchestration
	llm/        OpenAI-compatible HTTP client
	parser/     Text parser for tool: NAME({...}) lines
	prompts/    System prompt builder
	tools/      read_file, list_files, edit_file, and registry
	utils/      Shared filesystem helpers
tests/        Parser, tools, and agent smoke tests
```

## Tools

The harness exposes three tools to the model:

1. `read_file` reads a file and returns its full contents.
2. `list_files` lists the direct contents of a directory.
3. `edit_file` either creates or overwrites a file when `old_str` is empty, or replaces the first occurrence of `old_str` with `new_str`.
4. `bash` executes a shell command with `/bin/bash` and returns stdout, stderr, exit code, and timeout state.

## Setup

Install dependencies with pnpm:

```bash
pnpm install
```

Create an environment file from the example and fill in your provider settings:

```bash
cp .env.example .env
```

Environment variables:

- `OPENAI_API_KEY`: API key for your OpenAI-compatible provider
- `OPENAI_BASE_URL`: base URL ending in `/v1`
- `OPENAI_MODEL`: model name to send to the chat completions endpoint
- `AGENT_MAX_ITERATIONS`: optional safety fuse for a single user turn; if unset, the inner loop keeps going until the model stops requesting tools

The `bash` tool accepts:

- `command`: shell command to execute
- `cwd`: optional working directory, resolved relative to the workspace root
- `timeout_ms`: optional timeout per command, capped at 300000 ms

## Running the Harness

Start the interactive CLI:

```bash
pnpm dev
```

Build the project:

```bash
pnpm build
```

Run the built CLI:

```bash
pnpm start
```

## Validation

Type-check the project:

```bash
pnpm typecheck
```

Run tests:

```bash
pnpm test
```

Run Biome checks:

```bash
pnpm lint
```

## Notes

- This is intentionally a tutorial-grade harness, not a production coding agent.
- The tool protocol is text based, not provider-native function calling.
- The harness does not include approvals, diff-based editing, search, or context compression.
- The `bash` tool is intentionally direct and can execute arbitrary commands from the model's output.
- The `edit_file` tool preserves the article's simple behavior so it is easy to understand and extend.
