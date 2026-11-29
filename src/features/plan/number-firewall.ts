import type { PlanBrief } from './brief-summary';
import { extractNumberWords, normalizeLocalizedDigits } from './number-words';

export interface FirewallResult {
  readonly passed: boolean;
  readonly unauthorizedTokens: readonly string[];
  readonly usedUserSupplied: readonly string[];
}

const UNICODE_POLLUTANT_TOKENS_RE = /(?:पी\.?\s*एम\.?|بي\s*إم)\s*2\.?5/gi;
const SAFE_TECH_TOKENS_RE = /\b(?:pm\s*2\.?5|pm\s*10|no\s*2|co\s*2e?|o\s*3|so\s*2|n\s*95|kn\s*95|ffp\s*2|merv[-\s]*13|epa\s*2024|24\s*h|10\s*m|5\s*km|m3\/h|ug\/m3|m2\/s)\b/gi;
const DIGIT_TOKEN_RE = /\b\d+(?:\.\d+)?\b/g;
const ATMOSPHERIC_CONTEXT_RE = /(?:aqi|pm2\.5|pm10|no2|o3|pbl|vc|ventilation|ug\/m3|µg\/m³|cadr|dose|co2e)/i;
const STRUCTURAL_SMALL_NUMS = new Set(['0', '0.5', '1', '2', '3', '4', '5', '8', '10', '15', '20', '24']);

function addNumericVariants(set: Set<string>, value: number): void {
  if (!Number.isFinite(value)) return;
  set.add(String(value));
  set.add(String(Math.round(value)));
  set.add(value.toFixed(1));
}

export function buildTruthNumberSet(brief: PlanBrief): Set<string> {
  const truth = new Set<string>(STRUCTURAL_SMALL_NUMS);
  const numbers = [
    brief.epaAqi, brief.cpcbAqi, brief.pm25, brief.pm10, brief.no2, brief.o3,
    brief.pblHeightM, brief.windSpeedMs, brief.ventilationCoeffM2s,
    brief.cstrSteadyStatePm25, brief.cstrAvoidedDoseUgDay, brief.cleanestDoseUg,
    brief.shortestDoseUg, brief.topAvoidedDoseUgDay, brief.topAvoidedCo2eKgWeek, 1500, 300,
  ];
  for (const n of numbers) addNumericVariants(truth, n);
  for (const part of [brief.bestWindowStartHour, brief.bestWindowEndHour, brief.worstWindowStartHour, brief.worstWindowEndHour]) {
    for (const seg of part.split(':')) truth.add(String(Number(seg)));
  }
  return truth;
}

export function extractUserSuppliedNumbers(sanitizedNotes: string): Set<string> {
  const normalized = normalizeLocalizedDigits(sanitizedNotes);
  const out = new Set<string>();
  for (const m of normalized.matchAll(DIGIT_TOKEN_RE)) out.add(String(Number(m[0])));
  return out;
}

function classifyDigitTokens(
  normalized: string,
  truth: Set<string>,
  userSupplied: Set<string>,
): { unauthorized: string[]; usedUser: string[] } {
  const unauthorized: string[] = [];
  const usedUser: string[] = [];
  for (const match of normalized.matchAll(DIGIT_TOKEN_RE)) {
    const raw = match[0];
    const canon = String(Number(raw));
    if (truth.has(raw) || truth.has(canon)) continue;
    const windowCtx = normalized.slice(Math.max(0, match.index - 12), match.index + raw.length + 12);
    if (userSupplied.has(canon) && !ATMOSPHERIC_CONTEXT_RE.test(windowCtx)) usedUser.push(raw);
    else unauthorized.push(raw);
  }
  return { unauthorized, usedUser };
}

export function runNumberFirewall(text: string, brief: PlanBrief, sanitizedNotes: string): FirewallResult {
  const truth = buildTruthNumberSet(brief);
  const userSupplied = extractUserSuppliedNumbers(sanitizedNotes);
  const normalized = normalizeLocalizedDigits(text).replace(UNICODE_POLLUTANT_TOKENS_RE, ' ').replace(SAFE_TECH_TOKENS_RE, ' ');
  const { unauthorized, usedUser } = classifyDigitTokens(normalized, truth, userSupplied);
  for (const wordHit of extractNumberWords(normalized.toLowerCase())) {
    if (!truth.has(wordHit.numericValue)) unauthorized.push(wordHit.token);
  }
  return { passed: unauthorized.length === 0, unauthorizedTokens: unauthorized, usedUserSupplied: usedUser };
}
