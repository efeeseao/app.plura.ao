import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { VoteButton } from "@/components/vote-button/vote-button";
import { LocaleProvider } from "@/features/i18n/locale-provider";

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

  it("uses the same translated count and action in the wide layout", () => {
    render(
      <LocaleProvider locale="en">
        <VoteButton title="Kitanda" count={1} active={false} wide onClick={vi.fn()} />
      </LocaleProvider>,
    );

    expect(screen.getByRole("button", { name: "Support Kitanda: 1 support" })).toHaveTextContent(
      "Support",
    );
  });

  it("shows the count without offering a toggle to an ineligible member", async () => {
    const onClick = vi.fn();
    render(
      <VoteButton
        title="Kitanda"
        count={0}
        active={false}
        unavailable="Projecto próprio"
        onClick={onClick}
      />,
    );

    const count = screen.getByRole("button", { name: "Kitanda: 0 apoios" });
    expect(count).toBeDisabled();
    expect(count).not.toHaveAttribute("aria-pressed");
    await userEvent.click(count);
    expect(onClick).not.toHaveBeenCalled();
  });
});
