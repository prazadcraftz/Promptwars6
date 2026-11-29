import type { LocaleCode } from '../../config/env';
import type { PlanBrief } from './brief-summary';
import type { AssistantNarrative, ChatReply } from './schemas';

const NARRATIVE_BUILDERS: Readonly<Record<LocaleCode, (b: PlanBrief) => AssistantNarrative>> = {
  en: (b) => ({
    summary: `${b.locationName} is at US EPA AQI ${String(b.epaAqi)} and CPCB ${String(b.cpcbAqi)} with PM2.5 at ${String(b.pm25)} ug/m3 and PBL ${String(b.pblHeightM)} m.`,
    routineBrief: `Schedule outdoor movement between ${b.bestWindowStartHour} and ${b.bestWindowEndHour}; stay indoors during ${b.worstWindowStartHour}–${b.worstWindowEndHour}.`,
    iaqBrief: `Under CSTR mass-balance, sealing plus filtration drops steady-state PM2.5 to ${String(b.cstrSteadyStatePm25)} ug/m3, avoiding ${String(b.cstrAvoidedDoseUgDay)} ug/day.`,
    alternativeBrief: `Taking the ${b.cleanestRoutePath} corridor cuts trip dose to ${String(b.cleanestDoseUg)} ug versus ${String(b.shortestDoseUg)} ug on the shortest road.`,
    impactExplanation: `Your top priority step avoids ${String(b.topAvoidedDoseUgDay)} ug/day inhaled PM2.5 and ${String(b.topAvoidedCo2eKgWeek)} kg CO2e/week.`,
    disclaimer: 'Preventive environmental guidance only; seek medical care for respiratory symptoms.',
  }),
  hi: (b) => ({
    summary: `${b.locationName} में US EPA AQI ${String(b.epaAqi)} और CPCB NAQI ${String(b.cpcbAqi)} है (PM2.5 ${String(b.pm25)} ug/m3)।`,
    routineBrief: `बाहरी काम ${b.bestWindowStartHour}–${b.bestWindowEndHour} के बीच रखें और ${b.worstWindowStartHour}–${b.worstWindowEndHour} के स्मॉग शिखर से बचें।`,
    iaqBrief: `घरेलू CSTR मॉडल से स्थिर PM2.5 ${String(b.cstrSteadyStatePm25)} ug/m3 रहता है और ${String(b.cstrAvoidedDoseUgDay)} ug/day जोखिम घटता है।`,
    alternativeBrief: `सबसे स्वच्छ मार्ग ${b.cleanestRoutePath} चुनने से साँस का जोखिम ${String(b.cleanestDoseUg)} ug बनाम ${String(b.shortestDoseUg)} ug रहता है।`,
    impactExplanation: `शीर्ष उपाय अपनाने से प्रतिदिन ${String(b.topAvoidedDoseUgDay)} ug PM2.5 और साप्ताहिक ${String(b.topAvoidedCo2eKgWeek)} kg CO2e कम होता है।`,
    disclaimer: 'यह निवारक वायु-गुणवत्ता मार्गदर्शन है, आपातकालीन चिकित्सीय सलाह नहीं।',
  }),
  es: (b) => ({
    summary: `En ${b.locationName}, el AQI EPA es ${String(b.epaAqi)} y CPCB es ${String(b.cpcbAqi)} (PM2.5 ${String(b.pm25)} ug/m3).`,
    routineBrief: `Mueve salidas a ${b.bestWindowStartHour}–${b.bestWindowEndHour} y evita el pico de ${b.worstWindowStartHour}–${b.worstWindowEndHour}.`,
    iaqBrief: `La filtración interior reduce el PM2.5 estable a ${String(b.cstrSteadyStatePm25)} ug/m3 y evita ${String(b.cstrAvoidedDoseUgDay)} ug/day.`,
    alternativeBrief: `La ruta más limpia (${b.cleanestRoutePath}) baja la dosis a ${String(b.cleanestDoseUg)} ug frente a ${String(b.shortestDoseUg)} ug.`,
    impactExplanation: `Estas acciones evitan ${String(b.topAvoidedDoseUgDay)} ug diarios y ${String(b.topAvoidedCo2eKgWeek)} kg CO2e por semana.`,
    disclaimer: 'Guía preventiva de exposición ambiental; no reemplaza atención médica.',
  }),
  ar: (b) => ({
    summary: `في ${b.locationName}، مؤشر EPA هو ${String(b.epaAqi)} ومؤشر CPCB هو ${String(b.cpcbAqi)} (PM2.5 ${String(b.pm25)} ug/m3).`,
    routineBrief: `حدد المشاوير بين ${b.bestWindowStartHour} و${b.bestWindowEndHour} وتجنب ذروة ${b.worstWindowStartHour}–${b.worstWindowEndHour}.`,
    iaqBrief: `التنقية الداخلية تخفض PM2.5 إلى ${String(b.cstrSteadyStatePm25)} ug/m3 وتقلل التعرض بمقدار ${String(b.cstrAvoidedDoseUgDay)} ug/day.`,
    alternativeBrief: `المسار الأنظف ${b.cleanestRoutePath} يخفض الجرعة إلى ${String(b.cleanestDoseUg)} ug مقارنة بـ ${String(b.shortestDoseUg)} ug.`,
    impactExplanation: `تطبيق الإجراء الأعلى يوفر ${String(b.topAvoidedDoseUgDay)} ug يومياً و${String(b.topAvoidedCo2eKgWeek)} kg CO2e أسبوعياً.`,
    disclaimer: 'هذه إرشادات وقائية لجودة الهواء وليست بديلاً عن الاستشارة الطبية.',
  }),
};

const CHAT_BUILDERS: Readonly<Record<LocaleCode, (b: PlanBrief) => ChatReply>> = {
  en: (b) => ({
    answer: `In ${b.locationName}, aim outdoor tasks for ${b.bestWindowStartHour}–${b.bestWindowEndHour}; indoor filtration cuts exposure by ${String(b.cstrAvoidedDoseUgDay)} ug/day and corridor ${b.cleanestRoutePath} keeps trip dose at ${String(b.cleanestDoseUg)} ug.`,
    citedMetricLabel: `EPA AQI ${String(b.epaAqi)} · Vc ${String(b.ventilationCoeffM2s)} m2/s`,
    followUpPrompt: 'How does changing room sealing affect indoor PM2.5?',
  }),
  hi: (b) => ({
    answer: `${b.locationName} में बाहर निकलने का बेहतर समय ${b.bestWindowStartHour}–${b.bestWindowEndHour} है और घरेलू फ़िल्टर से ${String(b.cstrAvoidedDoseUgDay)} ug/day जोखिम घटता है।`,
    citedMetricLabel: `EPA AQI ${String(b.epaAqi)} · PM2.5 ${String(b.pm25)} ug/m3`,
    followUpPrompt: 'क्या मैं अपने कमरे का CADR मान जांचूं?',
  }),
  es: (b) => ({
    answer: `En ${b.locationName}, prioriza salidas entre ${b.bestWindowStartHour} y ${b.bestWindowEndHour}; tu purificación evita ${String(b.cstrAvoidedDoseUgDay)} ug/day.`,
    citedMetricLabel: `EPA AQI ${String(b.epaAqi)} · PM2.5 ${String(b.pm25)} ug/m3`,
    followUpPrompt: '¿Cómo cambia la dosis si uso el metro?',
  }),
  ar: (b) => ({
    answer: `في ${b.locationName}، أفضل نافذة تهوية هي ${b.bestWindowStartHour}–${b.bestWindowEndHour}، والتنقية توفر ${String(b.cstrAvoidedDoseUgDay)} ug/day.`,
    citedMetricLabel: `EPA AQI ${String(b.epaAqi)} · PM2.5 ${String(b.pm25)} ug/m3`,
    followUpPrompt: 'كيف تؤثر التهوية على تركيز PM2.5؟',
  }),
};

export function buildRulesNarrative(b: PlanBrief): AssistantNarrative {
  return NARRATIVE_BUILDERS[b.locale](b);
}

export function buildRulesChatReply(b: PlanBrief): ChatReply {
  return CHAT_BUILDERS[b.locale](b);
}
