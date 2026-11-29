import { getApp } from './app';
import type { AppEnv } from './config/env';
import { jsonErrorResponse } from './lib/http';

export default {
  async fetch(request: Request, env: AppEnv, ctx: ExecutionContext): Promise<Response> {
    const pathname = new URL(request.url).pathname;
    if (pathname.startsWith('/api/')) {
      return getApp(env).fetch(request, env, ctx);
    }
    if (env.ASSETS !== undefined) {
      return env.ASSETS.fetch(request);
    }
    return jsonErrorResponse(404, 'ASSET_NOT_FOUND', 'Static asset binding unavailable');
  },
};
