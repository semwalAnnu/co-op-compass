import { subHours } from "date-fns";
import { z } from "zod";
import { ProfileSchema, UpdateProfileSchema, type Profile } from "@/shared/contract";
import { buildJobFixture, DEMO_REFRESH_HOURS_AGO } from "./discover-fixture";
import type { DiscoverRepo } from "./discover-types";
import { ApiError } from "./types";

export const DEMO_DISCOVER_KEY = "coop-compass:demo:discover:v1";

const StoredSchema = z.object({
  profile: ProfileSchema.nullable(),
  dismissed: z.array(z.string()),
});
type Stored = z.infer<typeof StoredSchema>;

type KeyValueStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type Options = {
  storage?: KeyValueStore;
  now?: () => Date;
  latency?: number;
};

export type DemoDiscoverRepo = DiscoverRepo & { reset(): Promise<void> };

const EMPTY: Stored = { profile: null, dismissed: [] };

function memoryStore(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

export function createDemoDiscoverRepo(options: Options = {}): DemoDiscoverRepo {
  const now = options.now ?? (() => new Date());
  const latency = options.latency ?? 0;
  let store: KeyValueStore | null = options.storage ?? null;

  function getStore(): KeyValueStore {
    if (!store) {
      store = typeof window !== "undefined" && window.localStorage ? window.localStorage : memoryStore();
    }
    return store;
  }

  function load(): Stored {
    const raw = getStore().getItem(DEMO_DISCOVER_KEY);
    if (!raw) return { ...EMPTY, dismissed: [] };
    try {
      const parsed = StoredSchema.safeParse(JSON.parse(raw));
      if (parsed.success) return parsed.data;
    } catch {
      // unreadable, start over
    }
    return { ...EMPTY, dismissed: [] };
  }

  function save(state: Stored) {
    try {
      getStore().setItem(DEMO_DISCOVER_KEY, JSON.stringify(state));
    } catch {
      // storage full or unavailable
    }
  }

  async function tick() {
    if (latency > 0) await new Promise((r) => setTimeout(r, latency));
  }

  return {
    id: "demo",

    async listJobs(filters = {}) {
      await tick();
      const at = now();
      const dismissed = new Set(load().dismissed);
      const jobs = buildJobFixture(at)
        .filter((job) => !dismissed.has(job.id))
        .filter((job) => !filters.level || job.level === filters.level)
        .filter((job) => !filters.country || job.country === filters.country)
        .sort((a, b) => (b.postedAt ?? "").localeCompare(a.postedAt ?? ""));
      return { jobs, refreshedAt: subHours(at, DEMO_REFRESH_HOURS_AGO).toISOString() };
    },

    async dismiss(id) {
      await tick();
      const state = load();
      if (!state.dismissed.includes(id)) state.dismissed.push(id);
      save(state);
    },

    async undismiss(id) {
      await tick();
      const state = load();
      state.dismissed = state.dismissed.filter((d) => d !== id);
      save(state);
    },

    async getProfile() {
      await tick();
      return load().profile ?? null;
    },

    async saveProfile(input) {
      await tick();
      const parsed = UpdateProfileSchema.safeParse(input);
      if (!parsed.success) {
        throw new ApiError({
          code: "VALIDATION",
          message: parsed.error.issues[0]?.message ?? "Invalid profile",
          status: 400,
          details: parsed.error,
        });
      }
      const profile: Profile = { ...parsed.data, updatedAt: now().toISOString() };
      save({ ...load(), profile });
      return profile;
    },

    async deleteProfile() {
      await tick();
      save({ ...load(), profile: null });
    },

    async reset() {
      getStore().removeItem(DEMO_DISCOVER_KEY);
    },
  };
}
