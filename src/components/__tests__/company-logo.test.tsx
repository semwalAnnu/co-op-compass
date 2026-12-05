import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { CompanyLogo } from "@/components/application/company-logo";

describe("CompanyLogo", () => {
  it("renders an https logo without sending a referrer", () => {
    const { container } = render(<CompanyLogo company="Shopify" src="https://cdn.example.com/logo.png" />);
    const img = container.querySelector("img");
    expect(img).toHaveAttribute("src", "https://cdn.example.com/logo.png");
    expect(img).toHaveAttribute("referrerpolicy", "no-referrer");
  });

  it("falls back to a monogram for anything that isn't http(s)", () => {
    const { container, getByText } = render(<CompanyLogo company="Shopify" src="javascript:alert(1)" />);
    expect(container.querySelector("img")).toBeNull();
    expect(getByText("SH")).toBeInTheDocument();
  });
});
