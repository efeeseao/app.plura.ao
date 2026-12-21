import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { LocaleProvider } from "@/features/i18n/locale-provider";
import { Carousel } from "@/features/promotions/carousel";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("translates slide copy and navigation and keeps internal links in English", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  render(
    <LocaleProvider locale="en">
      <Carousel
        slides={[
          {
            id: "map",
            title: "Descubra projectos no mapa",
            text: "Explore projectos por província e descubra o que a diáspora está a criar.",
            cta: "Explorar o mapa",
            url: "/mapa",
            imageUrl: "/brand/plura-app-icon.svg",
            label: "",
          },
          {
            id: "ranking",
            title: "Acompanhe o ranking da semana",
            text: "Veja os anúncios com mais apoios e conheça os resultados das semanas anteriores.",
            cta: "Ver ranking",
            url: "/ranking",
            imageUrl: "/brand/plura-symbol.svg",
            label: "",
          },
        ]}
      />
    </LocaleProvider>,
  );

  expect(screen.getByRole("heading", { name: "Discover projects on the map" })).toBeVisible();
  expect(
    screen.getByText("Explore projects by province and discover what the diaspora is building."),
  ).toBeVisible();
  expect(screen.getByRole("link", { name: /Explore the map/ })).toHaveAttribute("href", "/en/mapa");

  fireEvent.click(screen.getByRole("button", { name: "View slide 2: Follow this week’s ranking" }));
  expect(screen.getByRole("heading", { name: "Follow this week’s ranking" })).toBeVisible();
  expect(screen.getByRole("link", { name: /View ranking/ })).toHaveAttribute("href", "/en/ranking");
});
