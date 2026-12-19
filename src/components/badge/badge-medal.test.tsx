import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BadgeMedal } from "@/components/badge/badge-medal";
import { ProfileBadge } from "@/components/badge/profile-badge";
import { VerifiedBadge } from "@/components/badge/verified-badge";
import { LocaleProvider } from "@/features/i18n/locale-provider";
import { badgeCatalog, badgeKeyValues } from "@/lib/badges";

describe("BadgeMedal", () => {
  it.each(badgeKeyValues)("draws %s", (key) => {
    const { container } = render(<BadgeMedal badgeKey={key} />);

    expect(container.querySelector(`svg[data-badge="${key}"]`)).not.toBeNull();
  });
});

describe("ProfileBadge", () => {
  it("is named after the badge", () => {
    render(<ProfileBadge badgeKey="founding-gold" membershipNumber={7} />);

    expect(screen.getByLabelText(new RegExp(badgeCatalog["founding-gold"].name))).toBeTruthy();
  });
});

describe("VerifiedBadge", () => {
  it("names the verification status in the active language", () => {
    render(
      <LocaleProvider locale="en">
        <VerifiedBadge />
      </LocaleProvider>,
    );
    expect(screen.getByRole("img", { name: "Verified profile" })).toBeTruthy();
  });
});
