import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { Board } from "@/components/board/board";
import { TooltipProvider } from "@/components/ui/tooltip";
import { makeApp } from "@/lib/__tests__/fixtures";

const apps = [
  makeApp({ id: "a", company: "Shopify", role: "Dev Intern", status: "SAVED", position: 1024 }),
  makeApp({ id: "b", company: "RBC", role: "Data Co-op", status: "SAVED", position: 2048 }),
  makeApp({ id: "c", company: "Faire", role: "Full Stack", status: "INTERVIEW", position: 1024 }),
  makeApp({ id: "d", company: "Figma", role: "SWE Intern", status: "REJECTED", position: 1024 }),
];

const renderBoard = (props: Partial<React.ComponentProps<typeof Board>> = {}) =>
  render(
    <TooltipProvider>
      <Board applications={apps} onMove={vi.fn()} {...props} />
    </TooltipProvider>,
  );

describe("Board", () => {
  it("renders every stage with its count, in position order", () => {
    renderBoard();
    for (const name of ["Saved", "Applied", "Interview", "Offer", "Rejected"]) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    }
    const saved = screen.getByRole("region", { name: "Saved" });
    expect(within(saved).getByLabelText("2 applications")).toBeInTheDocument();
    const cards = within(saved).getAllByRole("button", { name: / at / });
    expect(cards.map((c) => c.getAttribute("aria-label"))).toEqual(["Dev Intern at Shopify", "Data Co-op at RBC"]);
  });

  it("opens a card on click and on Enter", () => {
    const onOpen = vi.fn();
    renderBoard({ onOpen });
    const card = screen.getByRole("button", { name: "Full Stack at Faire" });
    fireEvent.click(card);
    fireEvent.keyDown(card, { key: "Enter", code: "Enter" });
    expect(onOpen).toHaveBeenCalledTimes(2);
    expect(onOpen).toHaveBeenCalledWith("c");
  });

  it("collapses the Rejected column and expands it again", () => {
    const onToggleRejected = vi.fn();
    renderBoard({ rejectedCollapsed: true, onToggleRejected });
    expect(screen.queryByRole("button", { name: "SWE Intern at Figma" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { expanded: false }));
    expect(onToggleRejected).toHaveBeenCalled();
  });

  it("offers an add button per column", () => {
    const onAdd = vi.fn();
    renderBoard({ onAdd });
    fireEvent.click(screen.getByRole("button", { name: "Add application to Offer" }));
    expect(onAdd).toHaveBeenCalledWith("OFFER");
  });
});
