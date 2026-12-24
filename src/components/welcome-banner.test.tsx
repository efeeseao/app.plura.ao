import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { WelcomeBanner } from "@/components/welcome-banner";
import { LocaleProvider } from "@/features/i18n/locale-provider";

it("introduces Plura and links to discovery in the active language", () => {
  render(
    <LocaleProvider locale="en">
      <WelcomeBanner />
    </LocaleProvider>,
  );

  expect(
    screen.getByRole("heading", {
      level: 1,
      name: "Digital products built in Angola and by the diaspora",
    }),
  ).toBeVisible();
  expect(
    screen.getByText(/Publish your project for free, find testers and get feedback/),
  ).toBeVisible();
  expect(screen.getByRole("link", { name: "Explore projects" })).toHaveAttribute(
    "href",
    "/en/projectos",
  );
  expect(screen.getByRole("link", { name: "Publish a project" })).toHaveAttribute(
    "href",
    "/projectos/meus",
  );
});
