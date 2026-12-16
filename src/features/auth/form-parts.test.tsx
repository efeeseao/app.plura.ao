import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Field, FormError } from "@/features/auth/form-parts";

describe("Field", () => {
  it("ties the error to the input", () => {
    render(<Field label="Email" name="email" type="email" error="Escreva um email válido." />);

    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Escreva um email válido.");
  });

  it("shows the hint until there is an error", () => {
    render(<Field label="Palavra-passe" name="password" hint="Pelo menos 10 caracteres." />);

    expect(screen.getByLabelText("Palavra-passe")).toHaveAccessibleDescription(
      "Pelo menos 10 caracteres.",
    );
  });

  it("lets a password be shown and hidden again", async () => {
    render(<Field label="Palavra-passe" name="password" type="password" />);
    const input = screen.getByLabelText("Palavra-passe");
    const toggle = screen.getByRole("button", { name: "Mostrar palavra-passe" });

    expect(input).toHaveAttribute("type", "password");
    await userEvent.click(toggle);
    expect(input).toHaveAttribute("type", "text");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(toggle);
    expect(input).toHaveAttribute("type", "password");
  });
});

describe("FormError", () => {
  it("keeps the alert region in place while empty, so a later error is announced", () => {
    render(<FormError />);

    expect(screen.getByRole("alert")).toBeEmptyDOMElement();
  });
});
