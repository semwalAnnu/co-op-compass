import { describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AppStateProvider } from "@/components/app/app-state";
import { DiscoverScreen } from "@/components/discover/discover-screen";
import { PRIVACY_COPY } from "@/components/discover/onboarding";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DiscoverRepoProvider, RepoContextProvider } from "@/lib/repo/context";
import { createDemoRepo } from "@/lib/repo/demo-repo";
import { createDemoDiscoverRepo } from "@/lib/repo/discover-demo";
import { buildJobFixture } from "@/lib/repo/discover-fixture";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/demo/discover" }));

const NOW = new Date();

function memory() {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) };
}

type Repos = { repo: ReturnType<typeof createDemoRepo>; discover: ReturnType<typeof createDemoDiscoverRepo> };

async function renderDiscover(seed?: (repos: Repos) => Promise<unknown>) {
  const repo = createDemoRepo({ storage: memory() });
  const discover = createDemoDiscoverRepo({ storage: memory(), now: () => NOW });
  await seed?.({ repo, discover });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <RepoContextProvider value={{ repo, mode: "demo", basePath: "/demo", scope: "demo", ready: true }}>
        <DiscoverRepoProvider repo={discover}>
          <TooltipProvider>
            <AppStateProvider>
              <DiscoverScreen />
            </AppStateProvider>
          </TooltipProvider>
        </DiscoverRepoProvider>
      </RepoContextProvider>
    </QueryClientProvider>,
  );
  return { repo, discover };
}

describe("Discover onboarding", () => {
  it("sets up a profile manually and shows matches", async () => {
    const { discover } = await renderDiscover();

    expect(await screen.findByText(PRIVACY_COPY)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Set up manually instead" }));

    const show = await screen.findByRole("button", { name: /Show my matches/ });
    expect(show).toBeDisabled();

    const input = screen.getByRole("combobox", { name: "Skills" });
    fireEvent.change(input, { target: { value: "reactjs" } });
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.change(input, { target: { value: "postg" } });
    expect(await screen.findByRole("option", { name: "PostgreSQL" })).toBeInTheDocument();
    fireEvent.keyDown(input, { key: "Enter" });

    const chips = screen.getByRole("list", { name: "Skills" });
    expect(within(chips).getByText("React")).toBeInTheDocument();
    expect(within(chips).getByText("PostgreSQL")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox", { name: "Co-op" }));
    const locations = screen.getByLabelText("Locations");
    fireEvent.change(locations, { target: { value: "Toronto" } });
    fireEvent.keyDown(locations, { key: "Enter" });

    expect(show).toBeEnabled();
    fireEvent.click(show);

    expect(await screen.findByRole("heading", { name: /postings ranked for you/ })).toBeInTheDocument();
    expect(await discover.getProfile()).toMatchObject({ skills: ["React", "PostgreSQL"], locations: ["Toronto"] });
    expect(screen.getByText("Updated 3 hours ago")).toBeInTheDocument();
  });
});

describe("Discover results", () => {
  it("ranks postings, saves one to the board and marks it", async () => {
    const { repo } = await renderDiscover(({ discover }) =>
      discover.saveProfile({ skills: ["TypeScript", "React", "Node.js", "PostgreSQL"], levels: ["COOP"], terms: [], locations: ["Toronto"], remoteOk: true }),
    );

    const list = await screen.findByRole("list", { name: "Matched postings" });
    const rows = within(list).getAllByRole("listitem").filter((li) => li.hasAttribute("aria-labelledby"));
    expect(rows.length).toBeGreaterThan(10);

    const top = rows[0];
    expect(within(top).getByText(/Match score \d+ of 100/)).toBeInTheDocument();
    const title = within(top).getByRole("heading").textContent ?? "";
    fireEvent.click(within(top).getByRole("button", { name: /to board$/ }));

    expect(await within(top).findByText("On your board")).toBeInTheDocument();
    await waitFor(async () => {
      const apps = await repo.list();
      expect(apps.some((a) => title.startsWith(a.role) && a.status === "SAVED" && a.url?.startsWith("https://example.com/"))).toBe(true);
    });
  });

  it("shows postings already on the board and filters to strong matches", async () => {
    const target = buildJobFixture(NOW).find((j) => j.company === "Ledgerleaf" && j.level === "INTERNSHIP")!;
    await renderDiscover(async ({ repo, discover }) => {
      await repo.create({ company: target.company, role: target.title, url: `${target.url}/`, status: "APPLIED" });
      await discover.saveProfile({ skills: ["TypeScript", "React", "Node.js", "PostgreSQL", "GraphQL"], levels: [], terms: [], locations: [], remoteOk: true });
    });

    const heading = await screen.findByRole("heading", { name: target.title });
    const row = heading.closest("li") as HTMLElement;
    expect(within(row).getByText("On your board")).toBeInTheDocument();
    expect(within(row).queryByRole("button", { name: /to board$/ })).toBeNull();

    const before = within(screen.getByRole("list", { name: "Matched postings" })).getAllByRole("heading").length;
    fireEvent.click(screen.getByRole("button", { name: /Strong matches only/ }));
    const after = within(screen.getByRole("list", { name: "Matched postings" })).getAllByRole("heading").length;
    expect(after).toBeLessThan(before);
    expect(screen.getByText(/of \d+ shown/)).toBeInTheDocument();
  });

  it("hides a posting", async () => {
    await renderDiscover(({ discover }) => discover.saveProfile({ skills: ["Go"], levels: [], terms: [], locations: [], remoteOk: true }));
    const list = await screen.findByRole("list", { name: "Matched postings" });
    const first = within(list).getAllByRole("heading")[0];
    const name = first.textContent ?? "";
    fireEvent.click(within(first.closest("li") as HTMLElement).getByRole("button", { name: /^Hide / }));
    await waitFor(() => expect(within(list).queryByRole("heading", { name })).toBeNull());
  });
});
