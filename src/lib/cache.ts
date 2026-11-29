export interface CachePort {
  getJson<T>(key: string, validate: (v: unknown) => v is T): Promise<T | null>;
  putJson(key: string, value: unknown, ttlSeconds: number): Promise<void>;
}

export class MemoryCacheAdapter implements CachePort {
  private readonly store = new Map<string, { expiresAt: number; payload: string }>();

  public getJson<T>(key: string, validate: (v: unknown) => v is T): Promise<T | null> {
    const entry = this.store.get(key);
    if (entry === undefined) return Promise.resolve(null);
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return Promise.resolve(null);
    }
    const parsed: unknown = JSON.parse(entry.payload);
    return Promise.resolve(validate(parsed) ? parsed : null);
  }

  public putJson(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    const expiresAt = Date.now() + Math.max(1, ttlSeconds) * 1000;
    this.store.set(key, { expiresAt, payload: JSON.stringify(value) });
    return Promise.resolve();
  }
}

export interface EdgeCacheLike {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
}

export class WorkersCacheAdapter implements CachePort {
  private readonly cache: EdgeCacheLike;

  public constructor(cache: EdgeCacheLike) {
    this.cache = cache;
  }

  private toCacheRequest(key: string): Request {
    return new Request(`https://cache.internal/${encodeURIComponent(key)}`, { method: 'GET' });
  }

  public async getJson<T>(key: string, validate: (v: unknown) => v is T): Promise<T | null> {
    const hit = await this.cache.match(this.toCacheRequest(key));
    if (hit === undefined) return null;
    try {
      const parsed: unknown = await hit.json();
      return validate(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  public async putJson(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    const ttl = Math.max(1, Math.floor(ttlSeconds));
    const response = new Response(JSON.stringify(value), {
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': `public, max-age=${String(ttl)}`,
      },
    });
    await this.cache.put(this.toCacheRequest(key), response);
  }
}

export function createEdgeCache(): CachePort {
  if (typeof caches !== 'undefined' && 'default' in caches) {
    return new WorkersCacheAdapter(caches.default);
  }
  return new MemoryCacheAdapter();
}
