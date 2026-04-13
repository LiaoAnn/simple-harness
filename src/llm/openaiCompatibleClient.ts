import type { ConversationMessage, LlmClient, LlmConfig } from "../types.js";

interface OpenAICompatibleErrorPayload {
  error?: {
    message?: string;
  };
}

interface OpenAICompatibleResponsePayload {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
}

export class OpenAICompatibleClient implements LlmClient {
  constructor(private readonly config: LlmConfig) {}

  async generateReply(conversation: ConversationMessage[]): Promise<string> {
    const response = await fetch(buildChatCompletionsUrl(this.config.baseURL), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.model,
        messages: conversation,
      }),
    });

    if (!response.ok) {
      const errorMessage = await readErrorMessage(response);
      throw new Error(`LLM request failed with ${response.status}: ${errorMessage}`);
    }

    const payload = (await response.json()) as OpenAICompatibleResponsePayload;
    const content = payload.choices?.[0]?.message?.content?.trim();

    if (!content) {
      throw new Error("The LLM returned an empty response.");
    }

    return content;
  }
}

function buildChatCompletionsUrl(baseURL: string | undefined): string {
  const resolvedBaseUrl = (baseURL ?? "https://api.openai.com/v1").replace(/\/$/u, "");
  return `${resolvedBaseUrl}/chat/completions`;
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as OpenAICompatibleErrorPayload;
    return payload.error?.message ?? response.statusText;
  } catch {
    return response.statusText;
  }
}
