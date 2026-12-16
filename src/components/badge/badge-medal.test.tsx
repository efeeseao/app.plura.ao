import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BadgeMedal } from "@/components/badge/badge-medal";
import { ProfileBadge } from "@/components/badge/profile-badge";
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
