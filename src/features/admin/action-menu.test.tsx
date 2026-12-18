import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { AdminActionMenu } from "@/features/admin/action-menu";

describe("AdminActionMenu", () => {
  it("opens a dialog with the keyboard and returns focus to the menu on close", async () => {
    const user = userEvent.setup();
    render(
      <AdminActionMenu
        name="Cartão SOS"
        actions={[
          {
            label: "Ocultar o projecto",
            description: "O projecto deixa de estar visível.",
            content: <button type="button">Confirmar</button>,
            destructive: true,
          },
        ]}
      />,
    );

    const trigger = screen.getByRole("button", { name: "Acções de Cartão SOS" });
    await user.tab();
    expect(trigger).toHaveFocus();
    await user.keyboard("{Enter}{ArrowDown}{Enter}");

    expect(await screen.findByRole("dialog", { name: "Ocultar o projecto" })).toBeVisible();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(trigger).toHaveFocus();
    });
  });

  it("opens an alert dialog and focuses cancellation for irreversible actions", async () => {
    const user = userEvent.setup();
    render(
      <AdminActionMenu
        name="Uma conta"
        actions={[
          {
            label: "Banir a conta",
            description: "A conta perde o acesso.",
            content: <button type="button">Confirmar</button>,
            destructive: true,
            irreversible: true,
          },
        ]}
      />,
    );

    await user.tab();
    await user.keyboard("{Enter}{ArrowDown}{Enter}");
    expect(await screen.findByRole("alertdialog", { name: "Banir a conta" })).toBeVisible();
    const cancel = screen.getByRole("button", { name: "Cancelar" });
    expect(cancel).toHaveFocus();
    await user.click(cancel);
    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });
  });
});
