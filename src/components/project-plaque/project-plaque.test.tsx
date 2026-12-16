import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  embedBannerLabel,
  ProjectEmbedBanner,
} from "@/components/project-plaque/project-embed-banner";
import { ProjectPlaque } from "@/components/project-plaque/project-plaque";
import { monthOf, plaquePeriodLabel } from "@/components/project-plaque/shared";

describe("plaquePeriodLabel", () => {
  it("writes a week as its number and year", () => {
    expect(plaquePeriodLabel("2026-W46")).toBe("SEMANA 46 · 2026");
    expect(plaquePeriodLabel("2026-W05")).toBe("SEMANA 5 · 2026");
  });

  it("writes a month by name", () => {
    expect(plaquePeriodLabel("2026-11")).toBe("NOVEMBRO 2026");
    expect(plaquePeriodLabel("2027-03")).toBe("MARÇO 2027");
  });

  it("returns null for a missing, malformed or impossible period", () => {
    expect(plaquePeriodLabel(null)).toBeNull();
    expect(plaquePeriodLabel("novembro")).toBeNull();
    expect(plaquePeriodLabel("2026-13")).toBeNull();
    expect(plaquePeriodLabel("2026-00")).toBeNull();
  });
});

describe("monthOf", () => {
  it("reads the month of a month period only", () => {
    expect(monthOf("2026-11")).toBe(11);
    expect(monthOf("2026-W46")).toBeNull();
    expect(monthOf(undefined)).toBeNull();
  });
});

describe("ProjectPlaque", () => {
  it("is named after its period when it has one", () => {
    render(<ProjectPlaque kind="weekly-top-1" period="2026-W46" />);

    expect(screen.getByRole("img", { name: "SEMANA 46 · 2026" })).toBeInTheDocument();
  });

  it("falls back to the name of the achievement", () => {
    render(<ProjectPlaque kind="staff-pick" />);

    expect(screen.getByRole("img", { name: "ESCOLHA DA EQUIPA" })).toBeInTheDocument();
  });

  it("shows the month number on the project of the month", () => {
    render(<ProjectPlaque kind="project-of-month" period="2026-11" />);

    expect(screen.getByText("11")).toBeInTheDocument();
  });

  it("shows the exact weekly place", () => {
    render(<ProjectPlaque kind="weekly-top-3" rank={2} />);

    expect(screen.getByText(/^2/)).toBeInTheDocument();
  });
});

describe("ProjectEmbedBanner", () => {
  it("labels an award with its place and short period", () => {
    expect(embedBannerLabel("weekly-top-3", "2026-W44", 2)).toBe("2º DA SEMANA · S44 2026");
    expect(embedBannerLabel("project-of-month", "2026-11")).toBe("PROJECTO DO MÊS · NOV 2026");
  });

  it("reads the upvote count aloud", () => {
    render(<ProjectEmbedBanner kind="upvotes" count={128} />);

    expect(screen.getByRole("img", { name: "APOIE NA Plura: 128 apoios" })).toBeInTheDocument();
  });

  it("carries the Angolan flag on every banner except the upvote count", () => {
    const { container: award } = render(<ProjectEmbedBanner kind="staff-pick" />);
    const { container: upvotes } = render(<ProjectEmbedBanner kind="upvotes" />);

    expect(award.querySelector('rect[fill="#CC092F"]')).not.toBeNull();
    expect(upvotes.querySelector('rect[fill="#CC092F"]')).toBeNull();
  });
});
