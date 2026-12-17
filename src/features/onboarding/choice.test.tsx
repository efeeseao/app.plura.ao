import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Choice } from "@/features/onboarding/choice";

describe("Choice", () => {
  it("is a native checkbox named by its label", async () => {
    render(<Choice type="checkbox" label="Estudante" value="student" name="profiles" />);
    const input = screen.getByRole("checkbox", { name: "Estudante" });

    await userEvent.click(screen.getByText("Estudante"));
    expect(input).toBeChecked();
  });

  it("cannot be picked while disabled", async () => {
    render(<Choice type="checkbox" label="Investidor" value="investor" name="profiles" disabled />);

    await userEvent.click(screen.getByText("Investidor"));
    expect(screen.getByRole("checkbox", { name: "Investidor" })).not.toBeChecked();
  });
});
