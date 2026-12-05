import type { Application, Status, StatusEvent } from "@/shared/contract";

export function makeApp(overrides: Partial<Application> & { id: string }): Application {
  const at = "2026-11-01T12:00:00.000Z";
  return {
    company: "Acme",
    role: "Developer Co-op",
    url: null,
    location: null,
    workMode: null,
    status: "SAVED",
    position: 1024,
    deadline: null,
    appliedAt: null,
    salary: null,
    notes: null,
    companyLogo: null,
    createdAt: at,
    updatedAt: at,
    statusChangedAt: at,
    ...overrides,
  };
}

export function makeEvent(applicationId: string, fromStatus: Status | null, toStatus: Status, at: string, n = 0): StatusEvent {
  return { id: `${applicationId}-${n}`, applicationId, fromStatus, toStatus, at };
}
