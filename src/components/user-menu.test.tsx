import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { UserMenu } from "@/components/user-menu";

vi.mock("@/features/auth/actions", () => ({ signOut: vi.fn() }));

it("shows and announces the verification mark only for a verified account", () => {
  const account = { name: "Ana", image: null, username: "ana" };
  const { rerender } = render(<UserMenu {...account} verified={false} />);

  const trigger = screen.getByRole("button", { name: "Abrir o menu da conta" });
  expect(trigger.querySelector('svg[aria-label="Perfil verificado"]')).toBeNull();

  rerender(<UserMenu {...account} verified />);
  expect(
    screen
      .getByRole("button", { name: "Abrir o menu da conta · Perfil verificado" })
      .querySelector('svg[aria-label="Perfil verificado"]'),
  ).not.toBeNull();
});
