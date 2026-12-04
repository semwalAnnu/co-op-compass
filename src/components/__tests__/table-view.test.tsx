import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { TableView } from "@/components/board/table-view";
import { makeApp } from "@/lib/__tests__/fixtures";

const apps = [
  makeApp({ id: "1", company: "Shopify", status: "OFFER" }),
  makeApp({ id: "2", company: "Arctic Wolf", status: "SAVED" }),
  makeApp({ id: "3", company: "Microsoft", status: "APPLIED" }),
];

const companies = () => screen.getAllByRole("row").slice(1).map((r) => r.getAttribute("aria-label"));

describe("TableView", () => {
  it("sorts by stage by default and toggles column sorting", () => {
    render(<TableView applications={apps} onOpen={vi.fn()} />);
    expect(companies()).toEqual([
      "Developer Co-op at Arctic Wolf",
      "Developer Co-op at Microsoft",
      "Developer Co-op at Shopify",
    ]);
    fireEvent.click(screen.getByRole("button", { name: /Company/ }));
    expect(screen.getByRole("columnheader", { name: /Company/ })).toHaveAttribute("aria-sort", "ascending");
    fireEvent.click(screen.getByRole("button", { name: /Company/ }));
    expect(companies()[0]).toBe("Developer Co-op at Shopify");
  });

  it("opens a row with the keyboard", () => {
    const onOpen = vi.fn();
    render(<TableView applications={apps} onOpen={onOpen} />);
    fireEvent.keyDown(screen.getByRole("row", { name: /Microsoft/ }), { key: "Enter" });
    expect(onOpen).toHaveBeenCalledWith("3");
  });
});
