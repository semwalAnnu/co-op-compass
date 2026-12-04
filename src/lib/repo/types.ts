import type {
  Application,
  BatchCreateInput,
  CreateApplicationInput,
  ExtractResult,
  MoveApplicationInput,
  Status,
  StatusEvent,
  UpdateApplicationInput,
} from "@/shared/contract";

export interface ApplicationsRepo {
  readonly id: "live" | "demo";
  list(): Promise<Application[]>;
  get(id: string): Promise<Application>;
  create(input: CreateApplicationInput): Promise<Application>;
  createBatch(input: BatchCreateInput): Promise<Application[]>;
  update(id: string, input: UpdateApplicationInput): Promise<Application>;
  move(id: string, input: MoveApplicationInput): Promise<Application>;
  remove(id: string): Promise<void>;
  rebalance(status: Status): Promise<Application[]>;
  events(applicationId: string): Promise<StatusEvent[]>;
  allEvents(since?: string): Promise<StatusEvent[]>;
  extract(urls: string[]): Promise<ExtractResult[]>;
}

export type ApiErrorCode = "UNAUTHORIZED" | "NOT_FOUND" | "VALIDATION" | "RATE_LIMITED" | "INTERNAL" | "NETWORK";

export class ApiError extends Error {
  readonly code: ApiErrorCode | string;
  readonly status: number;
  readonly details?: unknown;
  readonly retryAfter?: number;

  constructor(opts: { code: string; message: string; status: number; details?: unknown; retryAfter?: number }) {
    super(opts.message);
    this.name = "ApiError";
    this.code = opts.code;
    this.status = opts.status;
    this.details = opts.details;
    this.retryAfter = opts.retryAfter;
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case "UNAUTHORIZED":
        return "Your session expired. Sign in again to continue.";
      case "RATE_LIMITED":
        return error.retryAfter
          ? `Too many requests. Try again in ${error.retryAfter}s.`
          : "Too many requests. Try again in a moment.";
      case "NETWORK":
        return "Can't reach the server. Check your connection and try again.";
      case "NOT_FOUND":
        return "That application no longer exists.";
      default:
        return error.message || "Something went wrong.";
    }
  }
  if (error instanceof Error) return error.message;
  return "Something went wrong.";
}
