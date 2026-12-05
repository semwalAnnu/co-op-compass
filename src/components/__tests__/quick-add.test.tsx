import { useEffect } from "react";
import { describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { useAppState } from "@/components/app/app-state";
import { QuickAddDialog } from "@/components/application/quick-add-dialog";
import { renderWithApp } from "./test-utils";

function OpenOnMount() {
  const { openQuickAdd } = useAppState();
  useEffect(() => openQuickAdd(), []); // eslint-disable-line react-hooks/exhaustive-deps
  return <QuickAddDialog />;
}

describe("QuickAddDialog", () => {
  it("auto-fills from a link and saves the application", async () => {
    const { repo } = renderWithApp(<OpenOnMount />);
    const before = (await repo.list()).length;

    fireEvent.change(await screen.findByLabelText("Posting link"), {
      target: { value: "https://jobs.lever.co/wealthsimple/backend-developer-co-op" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Auto-fill from link" }));

    expect(await screen.findByDisplayValue("Wealthsimple")).toBeInTheDocument();
    expect(screen.getByLabelText(/^Role/)).toHaveValue("Backend Developer Co Op");

    fireEvent.click(screen.getByRole("button", { name: "Add application" }));
    await waitFor(async () => expect((await repo.list()).length).toBe(before + 1));
    const created = (await repo.list()).find((a) => a.url === "https://jobs.lever.co/wealthsimple/backend-developer-co-op");
    expect(created).toMatchObject({ company: "Wealthsimple", status: "SAVED" });
  });

  it("requires company and role when entering details manually", async () => {
    renderWithApp(<OpenOnMount />);
    fireEvent.click(await screen.findByRole("button", { name: "Enter details manually" }));
    fireEvent.click(screen.getByRole("button", { name: "Add application" }));
    expect(await screen.findByText("Add the company name")).toBeInTheDocument();
    expect(screen.getByText("Add the role title")).toBeInTheDocument();
  });
});
