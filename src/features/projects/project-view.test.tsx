import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProjectView } from "@/features/projects/project-view";
import type { OwnProject } from "@/features/projects/queries";
import { emptyProject } from "@/features/projects/schema";

const publishedAt = new Date("2026-12-18T12:00Z");
const idea: OwnProject = {
  ...emptyProject,
  name: "Uma ideia",
  id: "idea",
  slug: "uma-ideia",
  ownerId: "owner",
  status: "published",
  stage: "idea",
  mainUrl: null,
  logoUrl: null,
  logoKey: null,
  reviewNote: null,
  hiddenWithOwner: false,
  searchText: "",
  upvotes: 0,
  downvotes: 0,
  score: 0,
  commentCount: 0,
  publishedAt,
  submittedAt: publishedAt,
  createdAt: publishedAt,
  updatedAt: publishedAt,
  detailsCheckedAt: null,
  detailsReminderAt: null,
  images: [],
  credits: [],
  owner: { name: "Criador", image: null, badges: [], profile: null, hiddenAt: null },
};

describe("ProjectView public actions", () => {
  it("takes visitors to the comment box when an idea has no primary link", () => {
    render(<ProjectView project={idea} feedbackHref="#dar-feedback" />);
    expect(screen.getByRole("link", { name: "Dar feedback" })).toHaveAttribute(
      "href",
      "#dar-feedback",
    );
  });

  it("keeps the primary link and tags both primary and secondary links when enabled", () => {
    render(
      <ProjectView
        project={{
          ...idea,
          mainUrl: "https://example.com/",
          demoUrl: "https://example.com/demo?version=1#preview",
          tagLinks: true,
        }}
        feedbackHref="#dar-feedback"
      />,
    );
    expect(screen.getByRole("link", { name: /^Visitar/ })).toHaveAttribute(
      "href",
      "https://example.com/?utm_source=plura",
    );
    expect(screen.getByRole("link", { name: /^Demonstração/ })).toHaveAttribute(
      "href",
      "https://example.com/demo?version=1&utm_source=plura#preview",
    );
    expect(screen.queryByRole("link", { name: "Dar feedback" })).not.toBeInTheDocument();
  });

  it.each([
    ["public-beta", "Experimentar"],
    ["available", "Experimentar"],
    ["waitlist", "Entrar na lista de espera"],
    ["invite-only", "Pedir acesso"],
  ])("labels the main link for %s", (availability, label) => {
    render(<ProjectView project={{ ...idea, availability, mainUrl: "https://example.com/" }} />);

    expect(screen.getByRole("link", { name: new RegExp(label) })).toHaveAttribute(
      "href",
      "https://example.com/",
    );
  });

  it("links collaboration requests to the repository and public contact", () => {
    render(
      <ProjectView
        project={{
          ...idea,
          requests: ["contributors", "partnerships"],
          sourceUrl: "https://github.com/example/project",
          owner: {
            ...idea.owner,
            profile: {
              username: "criador",
              shownBadge: null,
              linkedinUrl: "https://www.linkedin.com/in/criador",
            },
          },
        }}
      />,
    );

    expect(screen.getByRole("link", { name: /Ver repositório/ })).toHaveAttribute(
      "href",
      "https://github.com/example/project",
    );
    expect(screen.getByRole("link", { name: /Contactar pelo LinkedIn/ })).toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/criador",
    );
  });

  it("omits the contact action when the owner’s profile is hidden", () => {
    render(
      <ProjectView
        project={{
          ...idea,
          requests: ["mentoring"],
          owner: {
            ...idea.owner,
            hiddenAt: publishedAt,
            profile: {
              username: "criador",
              shownBadge: null,
              linkedinUrl: "https://www.linkedin.com/in/criador",
            },
          },
        }}
      />,
    );

    expect(screen.queryByRole("link", { name: /Contactar pelo LinkedIn/ })).toBeNull();
    expect(screen.queryByRole("link", { name: "Ver perfil do responsável" })).toBeNull();
  });
});
