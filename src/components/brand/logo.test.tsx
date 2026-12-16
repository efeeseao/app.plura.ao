import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Logo, LogoMark } from "@/components/brand/logo";

describe("Logo", () => {
  it("is read as the name, with the drawings hidden from screen readers", () => {
    const { container } = render(<Logo />);

    expect(screen.getByText("Plura")).toBeInTheDocument();
    for (const svg of container.querySelectorAll("svg")) {
      expect(svg).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("fills the link with Lime in the colour version", () => {
    const { container } = render(<LogoMark />);

    expect(container.querySelectorAll("path")).toHaveLength(3);
    expect(container.querySelector('path[fill="var(--lime)"]')).not.toBeNull();
  });

  it("cuts the link out instead of colouring it in the one-colour version", () => {
    const { container } = render(<LogoMark mono />);

    expect(container.querySelectorAll("path")).toHaveLength(1);
    expect(container.querySelector("path")).toHaveAttribute("fill-rule", "evenodd");
  });
});
