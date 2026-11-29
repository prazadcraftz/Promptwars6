import { Type, type Schema } from '@google/genai/web';

export const GEMINI_PRIMARY_MODEL = 'gemini-3.5-flash-lite';
export const GEMINI_REPAIR_MODEL = 'gemini-2.5-flash';

export const ASSISTANT_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING, description: 'Two concise grounded sentences summarizing current AQI and PBL dispersion.' },
    routineBrief: { type: Type.STRING, description: 'Time-targeted outdoor/commute routine grounded in best/worst windows.' },
    iaqBrief: { type: Type.STRING, description: 'Indoor air quality hack grounded in CSTR steady-state and avoided ug/day.' },
    alternativeBrief: { type: Type.STRING, description: 'Sustainable family or community alternative grounded in corridor/factor data.' },
    impactExplanation: { type: Type.STRING, description: 'Clear direct exposure and CO2e impact explanation using exact brief numbers.' },
    disclaimer: { type: Type.STRING, description: 'Short preventive guidance disclaimer.' },
  },
  required: ['summary', 'routineBrief', 'iaqBrief', 'alternativeBrief', 'impactExplanation', 'disclaimer'],
};

export const CHAT_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    answer: { type: Type.STRING, description: 'Direct grounded answer using only facts and numbers from PlanBrief.' },
    citedMetricLabel: { type: Type.STRING, description: 'Compact label citing the exact metric used.' },
    followUpPrompt: { type: Type.STRING, description: 'One concise next question the family can explore.' },
  },
  required: ['answer', 'citedMetricLabel', 'followUpPrompt'],
};
