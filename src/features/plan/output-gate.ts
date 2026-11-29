import type { PlanBrief } from './brief-summary';
import { runNumberFirewall } from './number-firewall';
import { AssistantNarrativeSchema, ChatReplySchema, type AssistantNarrative, type ChatReply } from './schemas';

export type GateResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly reasons: readonly string[] };

const TERMINAL_PUNCT_RE = /[.!?।؟]$/;
const PLACEHOLDER_RE = /\b(todo|tbd|placeholder|lorem ipsum)\b|\.\.\.$|\[insert/i;

const DANGEROUS_REASSURANCE_RE: readonly RegExp[] = [
  /\b(air is safe|air is clean|safe for outdoor exercise|open all windows|no mask needed)\b/i,
  /(हवा बिल्कुल साफ|हवा सुरक्षित है|मास्क की जरूरत नहीं)/u,
  /(aire est[aá] limpio|aire seguro para ejercicio|abre todas las ventanas)/i,
  /(الهواء نقي|الهواء آمن للرياضة|افتح جميع النوافذ)/u,
];

function checkSentenceQuality(fields: readonly string[]): string[] {
  const reasons: string[] = [];
  for (const field of fields) {
    const trimmed = field.trim();
    if (!TERMINAL_PUNCT_RE.test(trimmed)) reasons.push(`Incomplete sentence ending: ${trimmed.slice(0, 40)}`);
    if (PLACEHOLDER_RE.test(trimmed)) reasons.push(`Placeholder or truncated ellipsis detected`);
  }
  return reasons;
}

function checkRiskClaims(combinedText: string, brief: PlanBrief): string[] {
  if (brief.epaAqi <= 150 && !brief.isInversionTrap) return [];
  const hits: string[] = [];
  for (const re of DANGEROUS_REASSURANCE_RE) {
    if (re.test(combinedText)) hits.push(`Contradictory low-risk claim during high pollution (${re.source})`);
  }
  return hits;
}

function parseJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  return JSON.parse(trimmed);
}

export function validateNarrativeOutput(rawText: string, brief: PlanBrief, sanitizedNotes: string): GateResult<AssistantNarrative> {
  let rawJson: unknown;
  try {
    rawJson = parseJsonObject(rawText);
  } catch {
    return { ok: false, reasons: ['Output was not valid JSON'] };
  }
  const parsed = AssistantNarrativeSchema.safeParse(rawJson);
  if (!parsed.success) return { ok: false, reasons: ['Output failed strict AssistantNarrative schema'] };

  const values = Object.values(parsed.data);
  const combined = values.join(' ');
  const reasons = [
    ...checkSentenceQuality(values),
    ...checkRiskClaims(combined, brief),
  ];
  const firewall = runNumberFirewall(combined, brief, sanitizedNotes);
  if (!firewall.passed) reasons.push(`Unauthorized numbers: ${firewall.unauthorizedTokens.join(', ')}`);

  return reasons.length === 0 ? { ok: true, data: parsed.data } : { ok: false, reasons };
}

export function validateChatOutput(rawText: string, brief: PlanBrief, sanitizedNotes: string): GateResult<ChatReply> {
  let rawJson: unknown;
  try {
    rawJson = parseJsonObject(rawText);
  } catch {
    return { ok: false, reasons: ['Chat output was not valid JSON'] };
  }
  const parsed = ChatReplySchema.safeParse(rawJson);
  if (!parsed.success) return { ok: false, reasons: ['Chat output failed strict ChatReply schema'] };

  const values = [parsed.data.answer, parsed.data.followUpPrompt];
  const combined = `${parsed.data.answer} ${parsed.data.citedMetricLabel} ${parsed.data.followUpPrompt}`;
  const reasons = [
    ...checkSentenceQuality(values),
    ...checkRiskClaims(combined, brief),
  ];
  const firewall = runNumberFirewall(combined, brief, sanitizedNotes);
  if (!firewall.passed) reasons.push(`Unauthorized numbers: ${firewall.unauthorizedTokens.join(', ')}`);

  return reasons.length === 0 ? { ok: true, data: parsed.data } : { ok: false, reasons };
}
