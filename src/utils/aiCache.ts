/**
 * Deterministic canonical JSON serializer (sorts object keys) for request fingerprinting.
 */
export function stableSerialize(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableSerialize(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys
    .map((k) => `${JSON.stringify(k)}:${stableSerialize(obj[k])}`)
    .join(',')}}`;
}

function fnv1aHash(input: string, seed = 2166136261): string {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function createAiRequestKey(endpoint: string, payload: unknown): string {
  const serialized = stableSerialize(payload);
  const h1 = fnv1aHash(serialized, 2166136261);
  const h2 = fnv1aHash(serialized, 3735928559);
  return `${endpoint}:${serialized.length}:${h1}${h2}`;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/**
 * Bounded LRU + TTL cache for idempotent AI analysis responses.
 */
export class AiResponseCache {
  private readonly store = new Map<string, CacheEntry<unknown>>();
  private readonly maxEntries: number;
  private readonly ttlMs: number;

  constructor(maxEntries = 25, ttlMs = 5 * 60_000) {
    this.maxEntries = Math.max(1, maxEntries);
    this.ttlMs = Math.max(1, ttlMs);
  }

  get<T>(key: string, now = Date.now()): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (now >= entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    // Refresh LRU order
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value as T;
  }

  set<T>(key: string, value: T, now = Date.now()): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, {
      value,
      expiresAt: now + this.ttlMs,
    });
  }

  clear(): void {
    this.store.clear();
  }

  size(): number {
    return this.store.size;
  }
}

/**
 * Coalesces concurrent identical in-flight async calls into a single shared Promise.
 */
export class InFlightRequestDeduper {
  private readonly active = new Map<string, Promise<unknown>>();

  run<T>(key: string, factory: () => Promise<T>): Promise<T> {
    const existing = this.active.get(key);
    if (existing) {
      return existing as Promise<T>;
    }

    const promise = Promise.resolve()
      .then(factory)
      .finally(() => {
        this.active.delete(key);
      });

    this.active.set(key, promise);
    return promise;
  }

  hasActive(key: string): boolean {
    return this.active.has(key);
  }

  activeCount(): number {
    return this.active.size;
  }
}
