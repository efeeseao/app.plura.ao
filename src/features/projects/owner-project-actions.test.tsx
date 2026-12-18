import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { OwnerProjectActions } from "@/features/projects/owner-project-actions";

const { cancelSubmission, deleteProject, withdrawProject } = vi.hoisted(() => ({
  cancelSubmission: vi.fn<(data: FormData) => Promise<void>>().mockResolvedValue(undefined),
  deleteProject: vi.fn<(data: FormData) => Promise<void>>().mockResolvedValue(undefined),
  withdrawProject: vi.fn<(data: FormData) => Promise<void>>().mockResolvedValue(undefined),
}));

vi.mock("@/features/projects/actions", () => ({
  cancelSubmission,
  deleteProject,
  withdrawProject,
}));

async function openMenu(status: string, publicHref: string | null = null) {
  const user = userEvent.setup();
  render(
    <OwnerProjectActions id="project" name="Exemplo" status={status} publicHref={publicHref} />,
  );
  const trigger = screen.getByRole("button", { name: "Acções de Exemplo" });
  trigger.focus();
  await user.keyboard("{Enter}");
  return { menu: within(await screen.findByRole("menu")), trigger, user };
}

describe("owner project actions", () => {
  it("groups the published project links with the withdrawal action", async () => {
    const { menu } = await openMenu("published", "/projectos/exemplo");

    expect(menu.getByRole("menuitem", { name: "Ver página" })).toHaveAttribute(
      "href",
      "/projectos/exemplo",
    );
    expect(menu.getByRole("menuitem", { name: "Métricas" })).toHaveAttribute(
      "href",
      "/publicar/project/metricas",
    );
    expect(menu.getByRole("menuitem", { name: "Retirar da Plura" })).toBeVisible();
    expect(menu.queryByRole("menuitem", { name: "Apagar projecto" })).not.toBeInTheDocument();
  });

  it("only allows previewing or cancelling submission while in review", async () => {
    const { menu } = await openMenu("in-review");

    expect(menu.getAllByRole("menuitem")).toHaveLength(2);
    expect(menu.getByRole("menuitem", { name: "Pré-visualizar" })).toHaveAttribute(
      "href",
      "/publicar/project/previsualizar",
    );
    expect(menu.getByRole("menuitem", { name: "Cancelar envio" })).toBeVisible();
  });

  it("requires confirmation before deleting a draft and restores focus when cancelled", async () => {
    const { menu, trigger, user } = await openMenu("draft");
    await user.click(menu.getByRole("menuitem", { name: "Apagar projecto" }));
    const confirmation = within(await screen.findByRole("dialog", { name: "Apagar projecto" }));
    expect(deleteProject).not.toHaveBeenCalled();

    await user.click(confirmation.getByRole("button", { name: "Voltar" }));
    await waitFor(() => {
      expect(trigger).toHaveFocus();
    });
    expect(deleteProject).not.toHaveBeenCalled();

    await user.keyboard("{Enter}");
    await user.click(await screen.findByRole("menuitem", { name: "Apagar projecto" }));
    await user.click(
      within(await screen.findByRole("dialog", { name: "Apagar projecto" })).getByRole("button", {
        name: "Apagar projecto",
      }),
    );
    expect(deleteProject.mock.calls[0]?.[0].get("projectId")).toBe("project");
    expect(deleteProject).toHaveBeenCalledTimes(1);
  });
});
