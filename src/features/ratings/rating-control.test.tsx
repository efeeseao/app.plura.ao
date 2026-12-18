import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { RatingControl } from "@/features/ratings/rating-control";

const { setRating } = vi.hoisted(() => ({ setRating: vi.fn() }));

vi.mock("@/features/ratings/actions", () => ({ setRating }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

it("records, updates and withdraws one rating with the returned public summary", async () => {
  setRating
    .mockReset()
    .mockResolvedValueOnce({ ok: true, summary: { average: 4, count: 1 } })
    .mockResolvedValueOnce({ ok: true, summary: { average: 5, count: 1 } })
    .mockResolvedValueOnce({ ok: true, summary: { average: null, count: 0 } });
  const user = userEvent.setup();
  render(
    <RatingControl
      projectId="project"
      initialStars={null}
      initialSummary={{ average: null, count: 0 }}
    />,
  );

  expect(screen.getByRole("button", { name: "Avaliar" })).toBeDisabled();
  await user.click(screen.getByRole("radio", { name: "4 estrelas" }));
  await user.type(
    screen.getByRole("textbox", { name: "Comentário privado (opcional)" }),
    "Muito útil.",
  );
  await user.click(screen.getByRole("button", { name: "Avaliar" }));
  expect(await screen.findByText("4,0 de 5")).toBeVisible();
  expect(screen.getByText("1 avaliação")).toBeVisible();

  await user.click(screen.getByRole("radio", { name: "5 estrelas" }));
  await user.click(screen.getByRole("button", { name: "Guardar avaliação" }));
  expect(await screen.findByText("5,0 de 5")).toBeVisible();
  expect(screen.getByText("1 avaliação")).toBeVisible();

  await user.click(screen.getByRole("button", { name: "Retirar avaliação" }));
  await waitFor(() => {
    expect(screen.getByRole("status")).toHaveTextContent("Ainda não há avaliações.");
  });
  expect(screen.queryByRole("radio", { checked: true })).not.toBeInTheDocument();
  expect(setRating.mock.calls).toEqual([
    [{ projectId: "project", stars: 4, comment: "Muito útil." }],
    [{ projectId: "project", stars: 5, comment: "Muito útil." }],
    [{ projectId: "project", stars: null, comment: "" }],
  ]);
});

it("lets a member change the comment without changing the stars", async () => {
  setRating.mockReset().mockResolvedValue({ ok: true, summary: { average: 3, count: 1 } });
  const user = userEvent.setup();
  render(
    <RatingControl
      projectId="project"
      initialStars={3}
      initialComment="Útil."
      initialSummary={{ average: 3, count: 1 }}
    />,
  );

  const comment = screen.getByRole("textbox", { name: "Comentário privado (opcional)" });
  const save = screen.getByRole("button", { name: "Guardar avaliação" });
  expect(save).toBeDisabled();
  await user.clear(comment);
  await user.type(comment, "  Melhorou bastante.  ");
  await user.click(save);
  await waitFor(() => {
    expect(save).toBeDisabled();
  });
  expect(setRating).toHaveBeenCalledExactlyOnceWith({
    projectId: "project",
    stars: 3,
    comment: "Melhorou bastante.",
  });
});
