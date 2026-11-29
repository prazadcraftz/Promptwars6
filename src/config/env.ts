export const SUPPORTED_LOCALES = ['en', 'hi', 'es', 'ar'] as const;

export type LocaleCode = (typeof SUPPORTED_LOCALES)[number];

export const MAX_BODY_BYTES = 4096;

export interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface AppEnv {
  APP_NAME: string;
  APP_ENV: string;
  GEMINI_API_KEY?: string;
  GOOGLE_AQ_API_KEY?: string;
  ASSETS?: AssetsBinding;
}
