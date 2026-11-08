import { MODEL_RATES, USD_PER_1000_NEURONS, type AiClient, type AiRequest, type AiResponse } from './client';

export interface MeterRecord {
  purpose: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  neurons: number;
  usd: number;
}

export function neuronsFor(model: string, inputTokens: number, outputTokens: number): number {
  const r = MODEL_RATES[model] ?? { inNeuronsPerM: 60000, outNeuronsPerM: 300000 }; // unknown model: assume expensive
  return (inputTokens * r.inNeuronsPerM + outputTokens * r.outNeuronsPerM) / 1_000_000;
}

export class BudgetExceeded extends Error {}

/**
 * Cost meter (R13.2, property P11). A call is only made if its worst case
 * (full input + maxTokens of output) fits in the remaining budget, so the
 * recorded cost can never exceed the cap.
 */
export class CostMeter {
  readonly records: MeterRecord[] = [];
  skipped = 0;

  constructor(
    readonly capUsd: number,
    /** Neurons still available today (R13.2a). Infinity when unknown. */
    private dailyNeuronsLeft = Infinity,
  ) {}

  get spentUsd(): number {
    return this.records.reduce((s, r) => s + r.usd, 0);
  }

  get spentNeurons(): number {
    return this.records.reduce((s, r) => s + r.neurons, 0);
  }

  worstCase(model: string, req: AiRequest): { neurons: number; usd: number } {
    const neurons = neuronsFor(model, Math.ceil((req.system.length + req.user.length) / 2), req.maxTokens);
    return { neurons, usd: (neurons / 1000) * USD_PER_1000_NEURONS };
  }

  canAfford(model: string, req: AiRequest): boolean {
    const w = this.worstCase(model, req);
    return this.spentUsd + w.usd <= this.capUsd && this.spentNeurons + w.neurons <= this.dailyNeuronsLeft;
  }

  async call(client: AiClient, purpose: string, req: AiRequest): Promise<AiResponse> {
    if (!this.canAfford(client.model, req)) {
      this.skipped++;
      throw new BudgetExceeded(`AI budget reached before "${purpose}"`);
    }
    const res = await client.run(req);
    // Record real usage. The reservation (2 chars per token, full maxTokens) is deliberately
    // pessimistic so real usage stays under it; if a provider ever reports more, we record it anyway.
    const neurons = res.neurons ?? neuronsFor(res.model, res.inputTokens, res.outputTokens);
    this.records.push({ purpose, model: res.model, inputTokens: res.inputTokens, outputTokens: res.outputTokens, neurons, usd: (neurons / 1000) * USD_PER_1000_NEURONS });
    return res;
  }
}
