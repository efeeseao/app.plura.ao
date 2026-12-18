import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import { WelcomeBanner } from "@/components/welcome-banner";
import { LocaleProvider } from "@/features/i18n/locale-provider";

it("renders the welcome banner and its actions in English", () => {
  render(
    <LocaleProvider locale="en">
      <WelcomeBanner />
    </LocaleProvider>,
  );

  expect(screen.getByRole("complementary", { name: "Welcome" })).toBeVisible();
  expect(screen.getByText("Welcome to Plura!")).toBeVisible();
  expect(screen.getByText(/A place to share and discover digital products/)).toBeVisible();
  expect(screen.getByRole("link", { name: "Explore projects" })).toHaveAttribute(
    "href",
    "/en/projectos",
  );
  expect(screen.getByRole("button", { name: "Dismiss the welcome banner" })).toBeVisible();
});
