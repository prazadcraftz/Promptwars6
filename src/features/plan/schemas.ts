import { z } from 'zod';
import { SUPPORTED_LOCALES } from '../../config/env';

const SectorSchema = z.enum(['center', 'north', 'south', 'east', 'west']);

export const HouseholdProfileSchema = z
  .object({
    mode: z.enum(['family', 'community']),
    locale: z.enum(SUPPORTED_LOCALES),
    ageGroup: z.enum(['infant', 'child', 'adult', 'senior']),
    hasSensitiveMember: z.boolean(),
    budgetTier: z.enum(['zero_cost', 'low_cost', 'equipment']),
    commuteMode: z.enum(['solo_car', 'carpool', 'bus', 'metro', 'walk_n95', 'cycle_n95']),
    roomVolumeM3: z.number().min(10).max(500),
    hasPurifier: z.boolean(),
    sealing: z.enum(['leaky', 'standard', 'weatherstripped']),
    cookingFuel: z.enum(['lpg', 'induction', 'biomass']),
    notes: z.string().max(400),
  })
  .strict();

export const PlanRequestSchema = z
  .object({
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    locationName: z.string().min(1).max(120),
    profile: HouseholdProfileSchema,
    originSector: SectorSchema.optional(),
    destinationSector: SectorSchema.optional(),
  })
  .strict();

export const ChatTurnSchema = z
  .object({
    role: z.enum(['user', 'assistant']),
    text: z.string().min(1).max(500),
  })
  .strict();

export const ChatRequestSchema = z
  .object({
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    locationName: z.string().min(1).max(120),
    profile: HouseholdProfileSchema,
    originSector: SectorSchema.optional(),
    destinationSector: SectorSchema.optional(),
    question: z.string().min(1).max(500),
    history: z.array(ChatTurnSchema).max(6),
  })
  .strict();

export const AssistantNarrativeSchema = z
  .object({
    summary: z.string().min(10).max(500),
    routineBrief: z.string().min(10).max(500),
    iaqBrief: z.string().min(10).max(500),
    alternativeBrief: z.string().min(10).max(500),
    impactExplanation: z.string().min(10).max(600),
    disclaimer: z.string().min(8).max(240),
  })
  .strict();

export const ChatReplySchema = z
  .object({
    answer: z.string().min(8).max(700),
    citedMetricLabel: z.string().min(2).max(120),
    followUpPrompt: z.string().min(5).max(180),
  })
  .strict();

export type AssistantNarrative = z.infer<typeof AssistantNarrativeSchema>;
export type ChatReply = z.infer<typeof ChatReplySchema>;
export type PlanRequestPayload = z.infer<typeof PlanRequestSchema>;
export type ChatRequestPayload = z.infer<typeof ChatRequestSchema>;
