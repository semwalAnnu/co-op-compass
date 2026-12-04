import type { KVNamespace } from '@cloudflare/workers-types';

export function createMockKV(): KVNamespace & { store: Map<string, string> } {
  const store = new Map<string, string>();

  return {
    store,
    get: async (key: string) => store.get(key) ?? null,
    put: async (key: string, value: string, options?: { expirationTtl?: number }) => {
      // Cloudflare rejects TTLs under 60 seconds, so the mock does too.
      if (options?.expirationTtl !== undefined && options.expirationTtl < 60) {
        throw new Error(`Invalid expiration_ttl of ${options.expirationTtl}`);
      }
      store.set(key, value);
    },
    delete: async (key: string) => {
      store.delete(key);
    },
    list: async (options?: { prefix?: string }) => {
      const keys = Array.from(store.keys())
        .filter((k) => !options?.prefix || k.startsWith(options.prefix))
        .map((name) => ({ name }));
      return { keys, list_complete: true, cacheStatus: null };
    },
  } as unknown as KVNamespace & { store: Map<string, string> };
}
