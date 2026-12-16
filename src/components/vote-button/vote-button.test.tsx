import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { VoteButton } from "@/components/vote-button/vote-button";

describe("VoteButton", () => {
  it("names the action and the count, and reports the click", async () => {
    const onClick = vi.fn();
    render(<VoteButton title="Kitanda" count={42} active={false} onClick={onClick} />);

    const button = screen.getByRole("button", { name: "Apoiar Kitanda: 42 apoios" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("offers to withdraw the support once given", () => {
    render(<VoteButton title="Kitanda" count={43} active onClick={vi.fn()} />);

    expect(
      screen.getByRole("button", { name: "Retirar apoio a Kitanda: 43 apoios" }),
    ).toHaveAttribute("aria-pressed", "true");
  });
});
