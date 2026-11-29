import { SUPPORTED_LOCALES, type AppEnv, type LocaleCode } from '../../config/env';

export interface HealthPayload {
  readonly ok: true;
  readonly status: 'ok';
  readonly app: string;
  readonly env: string;
  readonly locales: readonly LocaleCode[];
}

export function buildHealthStatus(env: AppEnv): HealthPayload {
  return {
    ok: true,
    status: 'ok',
    app: env.APP_NAME,
    env: env.APP_ENV,
    locales: SUPPORTED_LOCALES,
  };
}
