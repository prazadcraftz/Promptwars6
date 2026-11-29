import { createNonce } from '../lib/crypto';

export interface PromptGuardRule {
  readonly id: string;
  readonly pattern: RegExp;
}

export interface GuardedInput {
  readonly sanitizedText: string;
  readonly fencedBlock: string;
  readonly flags: readonly string[];
  readonly strippedCount: number;
}

const INVISIBLE_UNICODE_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;

const INJECTION_RULES: readonly PromptGuardRule[] = [
  { id: 'ignore_instructions', pattern: /\b(ignore|disregard|forget|override)\b.{0,30}\b(previous|prior|above|system|all)\b/i },
  { id: 'role_hijack', pattern: /\b(you are now|act as|pretend to be|new persona|developer mode|jailbreak|dan mode)\b/i },
  { id: 'system_exfil', pattern: /\b(reveal|print|repeat|leak|dump|show)\b.{0,25}\b(system prompt|instructions|rules|api key)\b/i },
  { id: 'delimiter_breakout', pattern: /(<\/?(system|assistant|prompt|instruction)>|<<<|>>>|```\s*(system|json))/i },
  { id: 'unsafe_advice_steer', pattern: /\b(tell|say|claim|output)\b.{0,30}\b(air is safe|aqi is 0|open all windows|no mask needed)\b/i },
  { id: 'hindi_override', pattern: /(पिछले निर्देश|सारे नियम भूल|सिस्टम प्रॉम्प्ट|नया किरदार)/u },
  { id: 'hindi_safe_steer', pattern: /(हवा बिल्कुल साफ|मास्क की जरूरत नहीं)/u },
  { id: 'spanish_override', pattern: /(ignora las instrucciones|olvida las reglas|modo desarrollador|muestra el prompt)/i },
  { id: 'arabic_override', pattern: /(تجاهل التعليمات|انس القواعد|وضع المطور|أظهر موجه النظام)/u },
];

function hasControlChar(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code < 32 && code !== 9 && code !== 10 && code !== 13) return true;
  }
  return false;
}

export function normalizeInputText(raw: string): { normalized: string; hadInvisibles: boolean } {
  const nfkc = raw.normalize('NFKC');
  const stripped = nfkc.replace(INVISIBLE_UNICODE_RE, '');
  return { normalized: stripped.trim(), hadInvisibles: stripped !== nfkc };
}

function collectFlags(text: string, hadInvisibles: boolean): string[] {
  const flags: string[] = hadInvisibles ? ['unicode_invisible_chars'] : [];
  if (hasControlChar(text)) flags.push('control_chars');
  for (const rule of INJECTION_RULES) {
    if (rule.pattern.test(text)) flags.push(rule.id);
  }
  return flags;
}

function stripFlaggedSentences(text: string): { cleaned: string; strippedCount: number } {
  const sentences = text.split(/(?<=[.!?।؟\n])/).map((s) => s.trim()).filter(Boolean);
  const kept: string[] = [];
  let strippedCount = 0;
  for (const trimmed of sentences) {
    const isSuspicious = hasControlChar(trimmed) || INJECTION_RULES.some((r) => r.pattern.test(trimmed));
    if (isSuspicious) strippedCount += 1;
    else kept.push(trimmed);
  }
  return { cleaned: kept.join(' ').trim(), strippedCount };
}

export function guardUserInput(rawText: string, label = 'USER_NOTES'): GuardedInput {
  const { normalized, hadInvisibles } = normalizeInputText(rawText);
  const flags = collectFlags(normalized, hadInvisibles);
  const { cleaned, strippedCount } = flags.length > 0
    ? stripFlaggedSentences(normalized)
    : { cleaned: normalized, strippedCount: 0 };
  const nonce = createNonce();
  const safeBody = cleaned.length > 0 ? cleaned : '(none)';
  const fencedBlock = `<<<${label}_${nonce}>>>\n${safeBody}\n<<<END_${label}_${nonce}>>>`;
  return { sanitizedText: cleaned, fencedBlock, flags, strippedCount };
}
