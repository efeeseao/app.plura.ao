/* eslint-disable no-restricted-imports -- Node runs this entry point without the Next.js path aliases. */
import { previousWeek, weekOf } from "../src/features/ranking/week.ts";
import { foundingBadgeFor } from "../src/lib/badges.ts";
import { categoryName } from "../src/lib/categories.ts";
import { demoPrefix } from "../src/lib/demo.ts";

export { demoPrefix };
export const demoId = (...parts) => [demoPrefix.slice(0, -1), ...parts].join("-");
export const demoEmail = (name) => `${demoPrefix}${name}@example.test`;

const dayMs = 86_400_000;
const daysAfter = (date, days) => new Date(date.getTime() + days * dayMs);
const at = (date) => ({ createdAt: date, updatedAt: date });
const dayOf = (date) => new Date(date.getTime() + 3_600_000).toISOString().slice(0, 10);

const people = [
  ["ana", "Ana Caxito"],
  ["mateus", "Mateus Sambizanga"],
  ["luzia", "Luzia Mussulo"],
  ["paulo", "Paulo Chibia"],
  ["ines", "Inês Kalandula"],
  ["rui", "Rui Tchivinguiro"],
  ["lara", "Lara Catumbela"],
  ["daniel", "Daniel Kuito"],
  ["yara", "Yara Cazenga"],
  ["bento", "Bento Quissama"],
  ["maria", "Maria Ganda"],
  ["ivo", "Ivo Lubango"],
  ["sara", "Sara Caluquembe"],
  ["elio", "Élio Tombwa"],
  ["carla", "Carla Mavinga"],
  ["andre", "André Cangandala"],
];

const locations = [
  { province: "luanda", country: "ao", locality: "Luanda" },
  { province: "benguela", country: "ao", locality: "Lobito" },
  { province: "huambo", country: "ao", locality: "Huambo" },
  { province: "huila", country: "ao", locality: "Lubango" },
  { province: "cabinda", country: "ao", locality: "Cabinda" },
  { province: "malanje", country: "ao", locality: "Malanje" },
  { province: "namibe", country: "ao", locality: "Moçâmedes" },
  { province: "uige", country: "ao", locality: "Uíge" },
  { province: null, country: "pt", locality: "Lisboa" },
  { province: null, country: "br", locality: "São Paulo" },
  { province: null, country: "gb", locality: "Londres" },
];

const products = [
  ["rota", "Rota Clara", "transport", "Planeia deslocações e compara percursos de táxi colectivo."],
  [
    "lavra",
    "Lavra Viva",
    "agriculture",
    "Registo de colheitas e preços para pequenas cooperativas.",
  ],
  [
    "estudo",
    "Banco de Estudo",
    "education",
    "Fichas de estudo que se podem guardar para ler sem rede.",
  ],
  [
    "posto",
    "Posto Aberto",
    "health",
    "Encontra unidades de saúde e consulta horários de atendimento.",
  ],
  [
    "factura",
    "Conta de Bairro",
    "finance",
    "Controla despesas e prepara orçamentos para pequenos negócios.",
  ],
  [
    "mercado",
    "Mercado à Porta",
    "e-commerce",
    "Catálogo de lojas de bairro com pedidos por mensagem.",
  ],
  [
    "mar",
    "Mar de Hoje",
    "fishing",
    "Diário de pesca e planeamento de saídas para associações costeiras.",
  ],
  [
    "palavra",
    "Palavra Viva",
    "languages",
    "Exercícios curtos de quimbundo para praticar em família.",
  ],
  [
    "agenda",
    "Agenda Criou",
    "productivity",
    "Organiza prazos, tarefas e reuniões de equipas pequenas.",
  ],
  [
    "energia",
    "Sol no Quintal",
    "energy",
    "Estima o consumo eléctrico e dimensiona sistemas solares.",
  ],
  [
    "cultura",
    "Palco Aberto",
    "culture",
    "Descobre exposições, oficinas e espectáculos perto de si.",
  ],
  [
    "agua",
    "Água Perto",
    "water",
    "Comunidade que sinaliza pontos de água e interrupções no serviço.",
  ],
  [
    "guia",
    "Trilhos do Planalto",
    "tourism",
    "Guias locais para planear caminhadas e visitas em grupo.",
  ],
  [
    "dados",
    "Dados de Praça",
    "data-analytics",
    "Transforma folhas de cálculo em relatórios para associações.",
  ],
  [
    "emprego",
    "Primeiro Ofício",
    "jobs",
    "Procura estágios, bolsas e oportunidades de primeiro emprego.",
  ],
  ["livro", "Estante Vizinha", "communities", "Empresta e troca livros na sua comunidade."],
  ["pagamento", "Troco Certo", "payments", "Confere cobranças e pagamentos de um pequeno negócio."],
  [
    "saude",
    "Caderno de Bem-Estar",
    "wellbeing",
    "Regista hábitos e prepara perguntas para a próxima consulta.",
  ],
  ["jogo", "Quiz da Banda", "games", "Desafios de cultura geral para jogar em família."],
  [
    "arquivo",
    "Arquivo do Bairro",
    "citizenship",
    "Uma ideia para preservar a memória de ruas e bairros.",
  ],
  ["eco", "Circuito Verde", "environment", "Partilha pontos de recolha e horários de reciclagem."],
  [
    "oficina",
    "Vizinhos de Oficina",
    "local-services",
    "Descobre quem faz pequenas reparações nas proximidades.",
  ],
  [
    "entregas",
    "Entrega Combinada",
    "logistics",
    "Organiza uma rota partilhada para lojas próximas.",
  ],
  [
    "ia",
    "Leitor de Actas",
    "artificial-intelligence",
    "Aplicação de inteligência artificial para organizar actas de reuniões.",
  ],
];

export function demoPeople(now, archive) {
  const createdAt = new Date(
    Math.min(daysAfter(now, -120).getTime(), daysAfter(archive.start, -30).getTime()),
  );
  return people.map(([key, name], index) => {
    const { province, country } = locations[index % locations.length];
    const userId = demoId("user", key);
    return {
      key,
      user: {
        id: userId,
        name: `${name} (Demo)`,
        email: demoEmail(key),
        emailVerified: true,
        onboardedAt: createdAt,
        ...at(createdAt),
      },
      profile: {
        userId,
        username: demoId(key),
        headline: "Perfil de demonstração da Plura",
        bio: "Esta conta fictícia apresenta exemplos de projectos, colaborações e participação na comunidade.",
        websiteUrl: `https://${key}.example/`,
        showLocation: index !== 11,
        ...at(createdAt),
      },
      onboarding: {
        userId,
        profiles: [index % 3 === 0 ? "founder" : "technology-professional"],
        objectives: ["discover-products", index % 2 === 0 ? "launch-product" : "networking"],
        residence: country === "ao" ? "angola" : "diaspora",
        province,
        country: country === "ao" ? null : country,
        originProvince: country === "ao" ? null : "luanda",
        foundUsBy: index % 2 === 0 ? "event" : "friends",
        ...at(createdAt),
      },
    };
  });
}

export function demoMemberBadges(demo, onboarded, now) {
  const members = new Map(onboarded.map(({ userId, memberNumber }) => [userId, memberNumber]));
  return demo.flatMap(({ key, user }, index) => {
    const badge = foundingBadgeFor(members.get(user.id));
    const badges = [badge, index === 1 ? "maintainer" : null, index < 2 ? "verified" : null];
    return badges.filter(Boolean).map((badgeKey) => ({
      id: demoId("member-badge", key, badgeKey),
      userId: user.id,
      badgeKey,
      awardedAt: now,
      seenAt: now,
    }));
  });
}

function searchText(project) {
  const words = [
    project.name,
    project.tagline,
    project.description,
    ...[project.mainCategory, ...project.secondaryCategories].map(categoryName),
  ]
    .join(" ")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  return ` ${words} `;
}

function projectRows(demo, now, archive) {
  const statuses = ["draft", "in-review", "changes-requested", "rejected", "withdrawn", "hidden"];
  return products.map(([key, name, mainCategory, tagline], index) => {
    const status = index < 18 ? "published" : statuses[index - 18];
    const recent = daysAfter(now, -1 - (index % 15));
    const createdAt =
      index < 5
        ? new Date(
            Math.min(
              daysAfter(now, -110 + index).getTime(),
              daysAfter(archive.start, -1).getTime(),
            ),
          )
        : recent;
    const { province, country, locality } = locations[index % locations.length];
    const idea = index === 17;
    const hasBase = index !== 16;
    const publishedAt = status === "published" ? createdAt : null;
    const row = {
      id: demoId("project", key),
      slug: status === "draft" ? null : demoId(key),
      ownerId: demo[(index + 1) % 3 === 0 ? (index % (demo.length - 1)) + 1 : 0].user.id,
      status,
      reviewNote: ["changes-requested", "rejected", "hidden"].includes(status)
        ? "Exemplo de decisão de moderação. Detalhe a proposta e indique como testar o produto."
        : null,
      name: `${name} (Demo)`,
      tagline,
      description:
        `${tagline}\n\nDados fictícios usados para demonstrar os fluxos da Plura. ` +
        "A equipa recolhe feedback da comunidade para melhorar a utilização em Angola e na diáspora.",
      mainCategory,
      secondaryCategories: [mainCategory === "productivity" ? "collaboration" : "productivity"],
      stage: idea ? "idea" : ["production", "prototype", "building"][index % 3],
      availability: idea ? "unavailable" : ["available", "public-beta", "waitlist"][index % 3],
      mainUrl: idea ? null : `https://${key}.example/`,
      docsUrl: index % 4 === 0 ? `https://${key}.example/guia` : null,
      tagLinks: index % 2 === 0,
      sourceCode: index % 3 === 0 ? "open-source" : "proprietary",
      monetization: index % 3 === 0 ? "free" : "freemium",
      customerTypes: [index % 2 === 0 ? "people" : "businesses"],
      baseCountry: hasBase ? country : null,
      baseProvince: hasBase ? province : null,
      baseLocality: hasBase ? locality : null,
      angolaTies: [country === "ao" ? "team-in-angola" : "team-in-diaspora", "serves-angola"],
      requests: index % 2 === 0 ? ["feedback", "testers"] : ["customers", "mentoring"],
      availableSince: !idea && publishedAt ? dayOf(publishedAt).slice(0, 7) : null,
      submittedAt: status === "draft" ? null : createdAt,
      publishedAt,
      detailsCheckedAt: publishedAt ? (index === 0 ? publishedAt : now) : null,
      ...at(createdAt),
    };
    return {
      ...row,
      searchText: searchText(row),
      upvotes: 0,
      downvotes: 0,
      score: 0,
      commentCount: 0,
    };
  });
}

export function demoCarouselSlides(now) {
  const timestamp = now.toISOString();
  return [
    {
      key: "mapa",
      title: "Descubra projectos no mapa",
      text: "Explore projectos por província e descubra o que a diáspora está a criar.",
      cta: "Explorar o mapa",
      url: "/mapa",
      imageUrl: "/brand/plura-app-icon.svg",
    },
    {
      key: "ranking",
      title: "Acompanhe o ranking da semana",
      text: "Veja os anúncios com mais apoios e conheça os resultados das semanas anteriores.",
      cta: "Ver ranking",
      url: "/ranking",
      imageUrl: "/brand/plura-symbol.svg",
    },
  ].map(({ key, ...slide }, index) => ({
    ...slide,
    id: demoId("promotion", "carousel", key),
    slot: "carousel",
    sponsored: false,
    advertiser: "",
    position: index + 1,
    startsAt: timestamp,
    endsAt: null,
    ...at(timestamp),
  }));
}

export function demoContent(demo, now, archive, staff) {
  const projects = projectRows(demo, now, archive);
  const published = projects.filter(({ status }) => status === "published");
  const [lead, second, third, fourth, fifth, sixth] = published;
  const member = (index) => demo[index].user.id;
  const others = (project) =>
    demo.map(({ user }) => user.id).filter((id) => id !== project.ownerId);
  const recent = daysAfter(now, -2);
  const current = weekOf(now);

  const votes = [];
  const ratings = [];
  const favorites = [];
  for (const [index, project] of published.entries()) {
    const voters = others(project).slice(0, index === 0 ? 13 : 3 + (index % 6));
    const reactions = voters.map((userId, position) => ({
      projectId: project.id,
      userId,
      value: 1,
      valid: position !== voters.length - 1,
      ...at(recent),
    }));
    project.upvotes = reactions.filter(({ value, valid }) => value === 1 && valid).length;
    project.score = project.upvotes;
    votes.push(...reactions);
    ratings.push(
      ...voters.slice(0, 4).map((userId, position) => ({
        projectId: project.id,
        userId,
        stars: [5, 4, 5, 3][position],
        comment:
          position === 0
            ? "Gostei da ideia. Uma versão que funcione sem rede ajudaria a testar no terreno."
            : null,
        ...at(recent),
      })),
    );
    favorites.push(
      ...voters.slice(0, 2).map((userId) => ({ projectId: project.id, userId, createdAt: recent })),
    );
    if (
      project.ownerId !== member(3) &&
      !favorites.some((row) => row.projectId === project.id && row.userId === member(3))
    ) {
      favorites.push({ projectId: project.id, userId: member(3), createdAt: recent });
    }
  }

  const commentTexts = [
    "Consegui planear a viagem em poucos passos. Podem indicar quando os horários são actualizados?",
    "Um mapa leve ajudaria quem tem uma ligação mais lenta.",
    "Seria útil guardar o percurso para consultar mais tarde.",
    "Há planos para incluir linhas interprovinciais?",
    "Gostei da distinção entre pontos de partida e de chegada.",
    "Os tempos de espera podem ser apresentados por faixa horária?",
    "Podemos sugerir a correcção de uma paragem?",
    "A pesquisa com nomes alternativos dos bairros seria útil.",
    "Quero experimentar esta aplicação no meu percurso habitual.",
    "Seria bom indicar pontos acessíveis a cadeiras de rodas.",
    "Para quem vem de fora, um pequeno guia explicaria o sistema de táxis.",
    "Um aviso de mudanças de trajecto pouparia tempo.",
    "A comunidade poderia partilhar pontos de embarque confirmados.",
    "Ajudaria ver a data da última confirmação de cada percurso.",
  ];
  const comments = commentTexts.map((body, index) => ({
    id: demoId("comment", index + 1),
    projectId: lead.id,
    authorId: member(1 + (index % (demo.length - 1))),
    parentId: null,
    body,
    status: "visible",
    score: index === 0 ? 2 : 0,
    editedAt: index === 0 ? now : null,
    createdAt: recent,
  }));
  comments.push(
    {
      id: demoId("comment", "reply"),
      projectId: lead.id,
      authorId: lead.ownerId,
      parentId: comments[0].id,
      body: "Obrigado pela sugestão. Vamos indicar a data de cada actualização.",
      status: "visible",
      score: 0,
      editedAt: null,
      createdAt: now,
    },
    {
      id: demoId("comment", "hidden"),
      projectId: lead.id,
      authorId: member(5),
      parentId: null,
      body: "Comentário de demonstração ocultado pela moderação.",
      status: "hidden",
      score: 0,
      editedAt: null,
      createdAt: recent,
    },
  );
  lead.commentCount = comments.filter(({ status }) => status === "visible").length;

  const windowOf = (key, date) =>
    new Date(Math.min(date.getTime(), daysAfter(key.start, 1).getTime()));
  const announcements = [
    ...published.map((project, index) =>
      announcement(project, index, current, windowOf(current, now)),
    ),
    ...published
      .slice(0, 5)
      .map((project, index) => announcement(project, index, archive, daysAfter(archive.start, 1))),
    ...["in-review", "rejected", "hidden"].map((status, index) => ({
      ...announcement(published[index], index, null, recent),
      status,
      publishedAt: null,
      weekKey: null,
      reviewNote:
        status === "in-review" ? null : "Exemplo de decisão sobre um anúncio de demonstração.",
    })),
  ];
  const supports = announcements.flatMap((notice, index) => {
    if (notice.status !== "published") return [];
    const project = published.find(({ id }) => id === notice.projectId);
    const rows = others(project).slice(
      0,
      index >= published.length ? 10 - (index - published.length) : (index % 8) + 2,
    );
    notice.supportCount = rows.length - 1;
    return rows.map((userId, ordinal) => ({
      announcementId: notice.id,
      userId,
      valid: ordinal !== rows.length - 1,
      createdAt: notice.publishedAt,
    }));
  });
  const archived = announcements.filter(({ weekKey }) => weekKey === archive.key);
  const ranking = archived.map((notice, index) => {
    const project = published[index];
    return {
      weekKey: archive.key,
      rank: index + 1,
      projectId: project.id,
      projectName: project.name,
      projectSlug: project.slug,
      tagline: project.tagline,
      announcementTitle: notice.title,
      announcementKind: notice.kind,
      score: notice.supportCount,
      upvotes: notice.supportCount,
      downvotes: 0,
    };
  });

  const badges = [
    ...ranking.map((row) => ({
      projectId: row.projectId,
      badgeKey: row.rank === 1 ? "weekly-top-1" : row.rank <= 3 ? "weekly-top-3" : "weekly-top-10",
      period: archive.key,
      rank: row.rank,
      celebratedAt: now,
    })),
    { projectId: lead.id, badgeKey: "upvotes-10", period: "", rank: null, celebratedAt: now },
    { projectId: second.id, badgeKey: "staff-pick", period: "", rank: null, celebratedAt: null },
  ].map((row) => ({
    ...row,
    id: demoId("achievement", row.projectId, row.badgeKey),
    awardedAt: now,
  }));

  const bannerUrl = "/brand/plura-logo-negative.svg";
  const promotions = ["banner", "carousel", "card"].map((slot, index) => ({
    id: demoId("promotion", slot),
    slot,
    sponsored: index !== 0,
    advertiser: index === 0 ? "" : "Estúdio Horizonte (Demo)",
    title: [
      "Demonstração da Plura",
      "Conheça os projectos de demonstração",
      "Estúdio Horizonte (Demo)",
    ][index],
    text: "Exemplo do espaço editorial ou patrocinado da Plura.",
    cta: "Saber mais",
    url: index === 0 ? "/sobre" : "https://horizonte.example/",
    imageUrl: index === 0 ? null : bannerUrl,
    startsAt: recent,
    endsAt: daysAfter(now, 14),
    position: 0,
    ...at(recent),
  }));
  const sponsors = [null, "education", "agriculture"].map((category, index) => ({
    id: demoId("sponsor", index + 1),
    name: ["Estúdio Horizonte", "Oficina Saber", "Cooperativa Rio Vivo"][index] + " (Demo)",
    url: "https://horizonte.example/",
    category,
    position: index,
    ...at(recent),
  }));
  const metrics = demoMetrics(published, [...promotions, ...sponsors], now);

  return {
    project: projects,
    project_image: ["/brand/plura-symbol.svg", "/brand/plura-logo-negative.svg"].map(
      (url, index) => ({
        id: demoId("image", index + 1),
        projectId: lead.id,
        url,
        key: demoId("image", index + 1),
        position: index,
        createdAt: recent,
      }),
    ),
    project_credit: ["accepted", "pending", "declined"].map((status, index) => ({
      id: demoId("credit", index + 1),
      projectId: lead.id,
      userId: member(index + 1),
      role: ["Design de produto", "Desenvolvimento", "Pesquisa"][index],
      status,
      invitedAt: recent,
      respondedAt: status === "pending" ? null : now,
    })),
    project_vote: votes,
    project_rating: ratings,
    favorite: favorites,
    project_comment: comments,
    comment_vote: [2, 3].map((index) => ({
      commentId: comments[0].id,
      userId: member(index),
      createdAt: recent,
    })),
    comment_report: [0, comments.length - 1].map((index) => ({
      commentId: comments[index].id,
      reporterId: member(4),
      reason: "off-topic",
      createdAt: recent,
      resolvedAt: index === 0 ? null : now,
    })),
    project_revision: [lead, second, third].map((project, index) => ({
      id: demoId("revision", index + 1),
      projectId: project.id,
      status: ["pending", "draft", "rejected"][index],
      changes: { tagline: "Nova apresentação para facilitar os primeiros testes." },
      note: index === 2 ? "Indique o público e a disponibilidade do produto." : null,
      sentAt: index === 1 ? null : recent,
      ...at(recent),
    })),
    report: [
      {
        id: demoId("report", "project"),
        targetType: "project",
        targetId: fourth.id,
        reporterId: member(7),
        reason: "broken-link",
        note: "Exemplo de denúncia por link partido.",
        createdAt: recent,
        resolvedAt: null,
      },
      {
        id: demoId("report", "profile"),
        targetType: "profile",
        targetId: member(8),
        reporterId: member(7),
        reason: "other",
        note: "Exemplo de denúncia já arquivada.",
        createdAt: recent,
        resolvedAt: now,
      },
    ],
    announcement: announcements,
    announcement_support: supports,
    ranking_week: [
      { key: archive.key, startsAt: archive.start, endsAt: archive.end, closedAt: archive.end },
    ],
    ranking_entry: ranking,
    project_badge: badges,
    feature: [
      feature(lead, "running", "approved", daysAfter(now, -1), 7, now),
      feature(second, "scheduled", "approved", daysAfter(now, 3), 14, now),
      feature(third, "requested", "requested", null, 30, now),
      feature(fourth, "ended", "approved", daysAfter(now, -20), 7, now),
      feature(fifth, "rejected", "rejected", null, 14, now),
      feature(sixth, "cancelled", "cancelled", null, 7, now),
    ],
    promotion: [...promotions, ...demoCarouselSlides(now)],
    sponsor: sponsors,
    ...metrics,
    waitlist_entry: Array.from({ length: 14 }, (_, index) => ({
      id: demoId("waitlist", index + 1),
      email: demoEmail(`waiting-${index + 1}`),
      createdAt: recent,
      notifiedAt: index < 3 ? now : null,
    })),
    early_access: Array.from({ length: 13 }, (_, index) => ({
      id: demoId("invite", index + 1),
      email: index < 2 ? demo[index].user.email : demoEmail(`invited-${index + 1}`),
      createdAt: recent,
      sentAt: index < 2 ? recent : null,
    })),
    notification: demoNotifications(demo, staff, lead, comments[0], now),
    audit_log: [
      audit(
        "verified",
        staff,
        "badge.granted",
        "user",
        member(0),
        demo[0].user.name,
        "Perfil verificado",
        now,
      ),
      audit(
        "moderation",
        staff,
        "target-reports.dismissed",
        "user",
        member(8),
        demo[8].user.name,
        "Denúncia fictícia arquivada.",
        recent,
      ),
      audit(
        "featured",
        staff,
        "feature.approved",
        "project",
        lead.id,
        lead.name,
        "Período de destaque de demonstração.",
        recent,
      ),
    ],
  };
}

function announcement(project, index, week, date) {
  const kind = ["presentation", "first-version", "major-update"][index % 3];
  return {
    id: demoId("announcement", project.slug, week?.key ?? "review"),
    projectId: project.id,
    kind,
    title: `${project.name}: ${["Apresentação", "Primeira versão", "Nova actualização"][index % 3]}`,
    body: `${project.tagline} Este anúncio mostra como partilhar uma novidade e receber apoios da comunidade.`,
    status: "published",
    reviewNote: null,
    weekKey: week?.key ?? null,
    supportCount: 0,
    submittedAt: date,
    publishedAt: date,
    ...at(date),
  };
}

function feature(project, key, status, startsAt, days, now) {
  const requestedAt = daysAfter(startsAt && startsAt < now ? startsAt : now, -2);
  return {
    id: demoId("feature", key),
    projectId: project.id,
    status,
    days,
    note: "Pedido fictício para demonstrar os fluxos de destaque.",
    reviewNote: status === "rejected" ? "Exemplo de pedido de destaque recusado." : null,
    startsAt,
    endsAt: startsAt ? daysAfter(startsAt, days) : null,
    requestedAt,
    decidedAt: status === "requested" || status === "cancelled" ? null : daysAfter(requestedAt, 1),
    endNoticeAt: key === "ended" ? now : null,
    ...at(requestedAt),
  };
}

function audit(key, staff, action, targetType, targetId, targetLabel, reason, createdAt) {
  return {
    id: demoId("audit", key),
    actorId: staff?.id ?? null,
    actorName: staff?.name ?? "Seed Plura",
    action,
    targetType,
    targetId,
    targetLabel,
    reason,
    createdAt,
  };
}

function demoNotifications(demo, staff, project, comment, now) {
  const projectHref = `/projectos/${project.slug}`;
  const notice = (number, userId, kind, text, href, readAt = null) => ({
    id: demoId("notice", number),
    userId,
    kind,
    text,
    href,
    readAt,
    ...at(daysAfter(now, -number / 48)),
  });
  const rows = [
    notice(
      1,
      project.ownerId,
      "rating-comment",
      "Recebeu um comentário privado de avaliação.",
      `${projectHref}#comentarios-avaliacoes`,
    ),
    notice(
      2,
      project.ownerId,
      "comment",
      `Há um novo comentário em ${project.name}.`,
      `${projectHref}?comentario=${comment.id}#comentario-${comment.id}`,
    ),
    notice(
      3,
      demo[1].user.id,
      "reply",
      "O dono respondeu ao seu comentário.",
      `${projectHref}?comentario=${comment.id}#comentario-${comment.id}`,
    ),
    notice(4, demo[2].user.id, "credit", "Foi convidado para um crédito de projecto.", "/conta"),
    notice(5, project.ownerId, "vote", `${project.name} recebeu novos apoios.`, projectHref, now),
    notice(
      6,
      project.ownerId,
      "team",
      "O seu perfil de demonstração foi verificado.",
      "/definicoes/perfil",
      now,
    ),
  ];
  if (staff) {
    rows.push(
      notice(7, staff.id, "queue", "Há um projecto de demonstração por rever.", "/admin/revisao"),
    );
  }
  return rows;
}

function demoMetrics(projects, targets, now) {
  const countries = ["ao", "pt", "br", "gb", "za", null];
  const site_visit = [];
  const project_visit = [];
  const project_click = [];
  const promotion_hit = [];
  for (let offset = 0; offset < 14; offset += 1) {
    const date = daysAfter(now, -offset);
    const day = dayOf(date);
    for (const [index, country] of countries.entries()) {
      const visitor = demoId("visitor", day, index + 1);
      const projectId = projects[(offset + index) % projects.length].id;
      site_visit.push({ day, visitor, country });
      project_visit.push({
        projectId,
        day,
        visitor,
        source: index % 2 === 0 ? "ranking" : "direct",
        createdAt: date,
      });
      if (index % 2 === 0) {
        project_click.push({ projectId, day, visitor, link: "main", createdAt: date });
      }
      const targetId = targets[index].id;
      promotion_hit.push({ targetId, kind: "view", day, visitor, createdAt: date });
      if (offset % 3 === 0)
        promotion_hit.push({ targetId, kind: "click", day, visitor, createdAt: date });
    }
  }
  return { site_visit, project_visit, project_click, promotion_hit };
}

export function availableArchive(now, latestClosed, firstAnnouncement, occupied) {
  const occupiedWeeks = new Set(occupied);
  const reference = latestClosed ?? firstAnnouncement ?? now;
  let week = previousWeek(weekOf(new Date(Math.min(now.getTime(), reference.getTime()))));
  while (occupiedWeeks.has(week.key)) week = previousWeek(week);
  return week;
}
