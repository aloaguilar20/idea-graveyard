/**
 * Provider-neutral AI client (REQUIREMENTS R13). Default: Cloudflare Workers AI.
 * Two transports: the Worker `AI` binding, and the REST API for the CLI.
 */

export interface AiRequest {
  system: string;
  user: string;
  maxTokens: number;
}

export interface AiResponse {
  text: string;
  inputTokens: number;
  outputTokens: number;
  /** Cost reported by the provider, when it reports one (Workers AI does). */
  neurons?: number;
  model: string;
}

export interface AiClient {
  model: string;
  run(req: AiRequest): Promise<AiResponse>;
}

/** Published rates (Workers AI pricing page, 2026-11-08). Neurons per million tokens. */
export const MODEL_RATES: Record<string, { inNeuronsPerM: number; outNeuronsPerM: number }> = {
  '@cf/google/gemma-4-26b-a4b-it': { inNeuronsPerM: 9091, outNeuronsPerM: 27273 },
  '@cf/zai-org/glm-4.7-flash': { inNeuronsPerM: 5500, outNeuronsPerM: 36400 },
};
export const USD_PER_1000_NEURONS = 0.011;
export const DEFAULT_MODEL = '@cf/google/gemma-4-26b-a4b-it';

interface WorkersAiResult {
  response?: string | object;
  choices?: Array<{ message?: { content?: string } }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number; neurons?: number };
}

function normalize(result: WorkersAiResult, model: string, req: AiRequest): AiResponse {
  const raw = result.response ?? result.choices?.[0]?.message?.content ?? '';
  const text = typeof raw === 'string' ? raw : JSON.stringify(raw);
  // If the provider omits usage, estimate (4 chars per token) so the meter never undercounts to zero.
  const est = (s: string) => Math.ceil(s.length / 4);
  return {
    text,
    inputTokens: result.usage?.prompt_tokens ?? est(req.system + req.user),
    outputTokens: result.usage?.completion_tokens ?? est(text),
    neurons: typeof result.usage?.neurons === 'number' ? result.usage.neurons : undefined,
    model,
  };
}

function body(req: AiRequest) {
  return {
    messages: [
      { role: 'system', content: req.system },
      { role: 'user', content: req.user },
    ],
    max_tokens: req.maxTokens,
    temperature: 0,
    // Gemma 4 reasons by default: on 60 peers it spent all 5 100 output tokens thinking and took
    // 144 s with an empty answer (live check, Nov 8). Our tasks are extraction, not puzzles.
    chat_template_kwargs: { enable_thinking: false },
  };
}

/** Inside the Worker: `env.AI` binding. */
export function bindingClient(ai: { run: (model: string, input: unknown) => Promise<unknown> }, model = DEFAULT_MODEL): AiClient {
  return {
    model,
    async run(req) {
      return normalize((await ai.run(model, body(req))) as WorkersAiResult, model, req);
    },
  };
}

/** From the CLI: REST API with an account id and an API token that has Workers AI permission. */
export function restClient(opts: { accountId: string; apiToken: string; fetch: typeof fetch; model?: string }): AiClient {
  const model = opts.model ?? DEFAULT_MODEL;
  return {
    model,
    async run(req) {
      const res = await opts.fetch(`https://api.cloudflare.com/client/v4/accounts/${opts.accountId}/ai/run/${model}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${opts.apiToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body(req)),
      });
      const data = (await res.json().catch(() => ({}))) as { success?: boolean; result?: WorkersAiResult; errors?: Array<{ message: string }> };
      if (!res.ok || data.success === false || !data.result) {
        throw new Error(`Workers AI ${res.status}: ${data.errors?.map((e) => e.message).join('; ') || 'no result'}`);
      }
      return normalize(data.result, model, req);
    },
  };
}
