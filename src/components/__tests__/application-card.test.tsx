import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ApplicationCard } from "@/components/board/application-card";
import { makeApp } from "@/lib/__tests__/fixtures";

const now = new Date("2026-12-03T12:00:00");

describe("ApplicationCard", () => {
  it("shows role, company, location, work mode and a monogram", () => {
    render(
      <ApplicationCard
        now={now}
        application={makeApp({ id: "1", company: "Wealthsimple", role: "Backend Co-op", location: "Toronto, ON", workMode: "HYBRID" })}
      />,
    );
    expect(screen.getByText("Backend Co-op")).toBeInTheDocument();
    expect(screen.getByText("Wealthsimple")).toBeInTheDocument();
    expect(screen.getByText("Toronto, ON")).toBeInTheDocument();
    expect(screen.getByText("Hybrid")).toBeInTheDocument();
    expect(screen.getByText("WE")).toBeInTheDocument();
  });

  it("marks urgent and overdue deadlines", () => {
    const { rerender } = render(<ApplicationCard now={now} application={makeApp({ id: "1", deadline: "2026-12-04" })} />);
    expect(screen.getByText("Due tomorrow")).toHaveClass("text-warning-text");
    rerender(<ApplicationCard now={now} application={makeApp({ id: "1", deadline: "2026-11-29" })} />);
    expect(screen.getByText("4d overdue")).toHaveClass("text-danger-text");
  });

  it("hides the deadline once an offer or rejection is in", () => {
    render(<ApplicationCard now={now} application={makeApp({ id: "1", status: "OFFER", deadline: "2026-12-04" })} />);
    expect(screen.queryByText("Due tomorrow")).not.toBeInTheDocument();
  });

  it("shows how long the card has been in its stage", () => {
    render(<ApplicationCard now={now} application={makeApp({ id: "1", statusChangedAt: "2026-11-28T12:00:00" })} />);
    expect(screen.getByText("5d")).toBeInTheDocument();
  });
});
