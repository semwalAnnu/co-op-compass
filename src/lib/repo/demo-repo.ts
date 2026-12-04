import { z } from "zod";
import {
  ApplicationSchema,
  POSITION_GAP,
  RebalanceApplicationsSchema,
  StatusEventSchema,
  BatchCreateSchema,
  CreateApplicationSchema,
  MoveApplicationSchema,
  UpdateApplicationSchema,
  type Application,
  type CreateApplicationInput,
  type StatusEvent,
} from "@/shared/contract";
import { positionAtEnd } from "@/lib/position";
import { extractFromUrl } from "./demo-extract";
import { buildSeed, type DemoState } from "./seed";
import { ApiError, type ApplicationsRepo } from "./types";

export const DEMO_STORAGE_KEY = "coop-compass:demo:v1";

const StoredStateSchema = z.object({
  applications: z.array(ApplicationSchema),
  events: z.array(StatusEventSchema),
});

type KeyValueStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type Options = {
  storage?: KeyValueStore;
  now?: () => Date;
  latency?: number;
  newId?: () => string;
};

export type DemoRepo = ApplicationsRepo & { reset(): Promise<void> };

function memoryStore(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

function validation(error: unknown): never {
  const message =
    error && typeof error === "object" && "issues" in error
      ? ((error as { issues: { message: string }[] }).issues[0]?.message ?? "Invalid input")
      : "Invalid input";
  throw new ApiError({ code: "VALIDATION", message, status: 400, details: error });
}

export function createDemoRepo(options: Options = {}): DemoRepo {
  const now = options.now ?? (() => new Date());
  const latency = options.latency ?? 0;
  const newId = options.newId ?? (() => crypto.randomUUID());
  let store: KeyValueStore | null = options.storage ?? null;

  function getStore(): KeyValueStore {
    if (!store) {
      store = typeof window !== "undefined" && window.localStorage ? window.localStorage : memoryStore();
    }
    return store;
  }

  function load(): DemoState {
    const raw = getStore().getItem(DEMO_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = StoredStateSchema.safeParse(JSON.parse(raw));
        if (parsed.success) return parsed.data;
      } catch {
        // unreadable, reseed below
      }
    }
    const seeded = buildSeed(now());
    save(seeded);
    return seeded;
  }

  function save(state: DemoState) {
    try {
      getStore().setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage full or unavailable; the in-memory result is still returned
    }
  }

  async function tick() {
    if (latency > 0) await new Promise((r) => setTimeout(r, latency));
  }

  function find(state: DemoState, id: string): Application {
    const app = state.applications.find((a) => a.id === id);
    if (!app) throw new ApiError({ code: "NOT_FOUND", message: "Application not found", status: 404 });
    return app;
  }

  function insert(state: DemoState, input: CreateApplicationInput): Application {
    const parsed = CreateApplicationSchema.safeParse(input);
    if (!parsed.success) validation(parsed.error);
    const data = parsed.data;
    const at = now().toISOString();
    const column = state.applications.filter((a) => a.status === data.status).map((a) => a.position);
    const app: Application = {
      id: newId(),
      company: data.company,
      role: data.role,
      url: data.url ?? null,
      location: data.location ?? null,
      workMode: data.workMode ?? null,
      status: data.status,
      position: positionAtEnd(column),
      deadline: data.deadline ?? null,
      appliedAt: data.status === "APPLIED" ? at : null,
      salary: data.salary ?? null,
      notes: data.notes ?? null,
      companyLogo: data.companyLogo ?? null,
      createdAt: at,
      updatedAt: at,
      statusChangedAt: at,
    };
    state.applications.push(app);
    state.events.push({ id: newId(), applicationId: app.id, fromStatus: null, toStatus: app.status, at });
    return app;
  }

  const sorted = (apps: Application[]) =>
    [...apps].sort((a, b) => {
      const order = ["SAVED", "APPLIED", "INTERVIEW", "OFFER", "REJECTED"];
      return order.indexOf(a.status) - order.indexOf(b.status) || a.position - b.position;
    });

  return {
    id: "demo",

    async list() {
      await tick();
      return sorted(load().applications);
    },

    async get(id) {
      await tick();
      return { ...find(load(), id) };
    },

    async create(input) {
      await tick();
      const state = load();
      const app = insert(state, input);
      save(state);
      return app;
    },

    async createBatch(input) {
      await tick();
      const parsed = BatchCreateSchema.safeParse(input);
      if (!parsed.success) validation(parsed.error);
      const state = load();
      const created = parsed.data.applications.map((a) => insert(state, a));
      save(state);
      return created;
    },

    async update(id, input) {
      await tick();
      const parsed = UpdateApplicationSchema.safeParse(input);
      if (!parsed.success) validation(parsed.error);
      const state = load();
      const app = find(state, id);
      const patch = Object.fromEntries(
        Object.entries(parsed.data).filter(([, v]) => v !== undefined),
      ) as Partial<Application>;
      Object.assign(app, patch, { updatedAt: now().toISOString() });
      save(state);
      return { ...app };
    },

    async move(id, input) {
      await tick();
      const parsed = MoveApplicationSchema.safeParse(input);
      if (!parsed.success) validation(parsed.error);
      const state = load();
      const app = find(state, id);
      const at = now().toISOString();
      if (app.status !== parsed.data.status) {
        state.events.push({ id: newId(), applicationId: id, fromStatus: app.status, toStatus: parsed.data.status, at });
        app.status = parsed.data.status;
        app.statusChangedAt = at;
        if (parsed.data.status === "APPLIED" && !app.appliedAt) app.appliedAt = at;
      }
      app.position = parsed.data.position;
      app.updatedAt = at;
      save(state);
      return { ...app };
    },

    async rebalance(status) {
      await tick();
      const parsed = RebalanceApplicationsSchema.safeParse({ status });
      if (!parsed.success) validation(parsed.error);
      const state = load();
      const column = state.applications.filter((a) => a.status === parsed.data.status).sort((a, b) => a.position - b.position);
      const at = now().toISOString();
      column.forEach((a, i) => {
        a.position = (i + 1) * POSITION_GAP;
        a.updatedAt = at;
      });
      save(state);
      return column.map((a) => ({ ...a }));
    },

    async remove(id) {
      await tick();
      const state = load();
      find(state, id);
      state.applications = state.applications.filter((a) => a.id !== id);
      state.events = state.events.filter((e) => e.applicationId !== id);
      save(state);
    },

    async events(applicationId) {
      await tick();
      const state = load();
      find(state, applicationId);
      return state.events.filter((e) => e.applicationId === applicationId).sort((a, b) => a.at.localeCompare(b.at));
    },

    async allEvents(since) {
      await tick();
      const list: StatusEvent[] = load().events;
      return list.filter((e) => !since || e.at >= since).sort((a, b) => a.at.localeCompare(b.at));
    },

    async extract(urls) {
      await tick();
      return urls.map(extractFromUrl);
    },

    async reset() {
      save(buildSeed(now()));
    },
  };
}
