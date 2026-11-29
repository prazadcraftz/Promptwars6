import type { CachePort } from '../../../lib/cache';
import { sha256Hex } from '../../../lib/crypto';
import { isRecord } from '../../../lib/guards';
import { guardUserInput } from '../../../middleware/prompt-guard';
import type { PlanBrief } from '../brief-summary';
import { validateChatOutput, validateNarrativeOutput } from '../output-gate';
import { buildRulesChatReply, buildRulesNarrative } from '../rules-fallback';
import type { AssistantNarrative, ChatReply } from '../schemas';
import { GoogleGenAITextGenerator, runWithRepair, type TextGenerator } from './gemini-client';
import { ASSISTANT_RESPONSE_SCHEMA, CHAT_RESPONSE_SCHEMA } from './gemini-schemas';

export { GoogleGenAITextGenerator, type TextGenerator };

const NARRATIVE_CACHE_TTL_SEC = 600;

export type GenerationSource = 'gemini' | 'gemini_repair' | 'rules' | 'cache';

export interface PlanNarrativeResult {
  readonly source: GenerationSource;
  readonly model: string;
  readonly promptGuardFlags: readonly string[];
  readonly narrative: AssistantNarrative;
}

export interface ChatReplyResult {
  readonly source: GenerationSource;
  readonly model: string;
  readonly promptGuardFlags: readonly string[];
  readonly reply: ChatReply;
}

export interface PlanGenerator {
  generateNarrative(brief: PlanBrief, notes: string): Promise<PlanNarrativeResult>;
  generateChat(brief: PlanBrief, notes: string, question: string, history: ReadonlyArray<{ role: string; text: string }>): Promise<ChatReplyResult>;
}

function isCachedNarrative(v: unknown): v is PlanNarrativeResult {
  return isRecord(v) && typeof v['source'] === 'string' && isRecord(v['narrative']);
}

export class GeminiPlanGenerator implements PlanGenerator {
  private readonly textGen: TextGenerator | null;
  private readonly cache: CachePort;

  public constructor(textGen: TextGenerator | null, cache: CachePort) {
    this.textGen = textGen;
    this.cache = cache;
  }

  public async generateNarrative(brief: PlanBrief, notes: string): Promise<PlanNarrativeResult> {
    const guarded = guardUserInput(notes, 'HOUSEHOLD_NOTES');
    const cacheKey = `narrative:v1:${await sha256Hex(JSON.stringify({ brief, notes: guarded.sanitizedText }))}`;
    const cached = await this.cache.getJson(cacheKey, isCachedNarrative);
    if (cached !== null) {
      return { ...cached, source: 'cache', promptGuardFlags: guarded.flags };
    }
    if (this.textGen === null) {
      return { source: 'rules', model: 'rules-v1', promptGuardFlags: guarded.flags, narrative: buildRulesNarrative(brief) };
    }
    const prompt = `PlanBrief:\n${JSON.stringify(brief)}\n\nHousehold Notes:\n${guarded.fencedBlock}`;
    const out = await runWithRepair(this.textGen, prompt, ASSISTANT_RESPONSE_SCHEMA, (raw) =>
      validateNarrativeOutput(raw, brief, guarded.sanitizedText),
    );
    if (out === null) {
      return { source: 'rules', model: 'rules-v1', promptGuardFlags: guarded.flags, narrative: buildRulesNarrative(brief) };
    }
    const result: PlanNarrativeResult = {
      source: out.source,
      model: out.model,
      promptGuardFlags: guarded.flags,
      narrative: out.data,
    };
    await this.cache.putJson(cacheKey, result, NARRATIVE_CACHE_TTL_SEC);
    return result;
  }

  public async generateChat(
    brief: PlanBrief,
    notes: string,
    question: string,
    history: ReadonlyArray<{ role: string; text: string }>,
  ): Promise<ChatReplyResult> {
    const guardedNotes = guardUserInput(notes, 'HOUSEHOLD_NOTES');
    const guardedQ = guardUserInput(question, 'USER_QUESTION');
    const flags = [...new Set([...guardedNotes.flags, ...guardedQ.flags])];
    if (this.textGen === null) {
      return { source: 'rules', model: 'rules-v1', promptGuardFlags: flags, reply: buildRulesChatReply(brief) };
    }
    const historyLines = history.slice(-4).map((t) => `${t.role}: ${guardUserInput(t.text, 'HIST').sanitizedText}`).join('\n');
    const prompt = `PlanBrief:\n${JSON.stringify(brief)}\n\nNotes:\n${guardedNotes.fencedBlock}\n\nHistory:\n${historyLines}\n\nQuestion:\n${guardedQ.fencedBlock}`;
    const out = await runWithRepair(this.textGen, prompt, CHAT_RESPONSE_SCHEMA, (raw) =>
      validateChatOutput(raw, brief, `${guardedNotes.sanitizedText} ${guardedQ.sanitizedText}`),
    );
    if (out === null) {
      return { source: 'rules', model: 'rules-v1', promptGuardFlags: flags, reply: buildRulesChatReply(brief) };
    }
    return { source: out.source, model: out.model, promptGuardFlags: flags, reply: out.data };
  }
}
