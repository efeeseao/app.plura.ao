import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";

import { LocaleProvider } from "@/features/i18n/locale-provider";
import { HomeRankingTabs } from "@/features/ranking/home-ranking-tabs";

it("starts on the current ranking and switches to the latest winners", async () => {
  const user = userEvent.setup();
  render(
    <LocaleProvider locale="en">
      <HomeRankingTabs current={<p>Current standings</p>} winners={<p>Previous standings</p>} />
    </LocaleProvider>,
  );

  const current = screen.getByRole("tab", { name: "This week’s ranking", selected: true });
  const winners = screen.getByRole("tab", { name: "Latest winners", selected: false });
  await user.click(winners);

  expect(winners).toHaveAttribute("aria-selected", "true");
  expect(current).toHaveAttribute("aria-selected", "false");
  expect(screen.getByRole("tabpanel", { name: "Latest winners" })).toHaveTextContent(
    "Previous standings",
  );

  await user.keyboard("{ArrowLeft}");
  expect(current).toHaveAttribute("aria-selected", "true");
});

it("shows the current ranking alone when no week has closed with entries", () => {
  render(<HomeRankingTabs current={<p>Classificação actual</p>} />);

  expect(screen.queryByRole("tablist")).toBeNull();
  expect(screen.getByRole("region", { name: "Ranking da semana" })).toHaveTextContent(
    "Classificação actual",
  );
});
