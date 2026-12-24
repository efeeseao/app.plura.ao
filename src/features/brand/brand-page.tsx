/*
 * The structure of this manual is adapted from upstream source by NunoLima10,
 * web/src/modules/brand/brand-page.tsx,
 * AGPL-3.0-only. See NOTICE.md.
 */

import { Cancel01Icon, Download01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Image from "next/image";
import { Suspense } from "react";
import { type ReactNode } from "react";

import { Logo, LogoMark, MARK_PATHS } from "@/components/brand/logo";
import { Link } from "@/components/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { BadgeShowcase } from "@/features/brand/badge-showcase";
import { BannerShowcase } from "@/features/brand/banner-showcase";
import { ClearSpace, MarkAnatomy } from "@/features/brand/brand-assets";
import { CelebrationShowcase } from "@/features/brand/celebration-showcase";
import { MotionShowcase } from "@/features/brand/motion-showcase";
import { PlaqueShowcase } from "@/features/brand/plaque-showcase";
import { LanguageSwitch } from "@/features/i18n/language-switch";
import { getTranslations } from "@/features/i18n/server";
import { provinces } from "@/lib/provinces";
import { cn } from "@/lib/utils";

const sections = [
  { id: "simbolo", title: "O símbolo" },
  { id: "logotipo", title: "Versões do logótipo" },
  { id: "espaco", title: "Espaço e tamanhos" },
  { id: "cor", title: "Cor" },
  { id: "tipografia", title: "Tipografia e voz" },
  { id: "provincias", title: "As províncias" },
  { id: "distintivos", title: "Distintivos" },
  { id: "placas", title: "Placas de projecto" },
  { id: "celebracoes", title: "Celebrações" },
  { id: "banners", title: "Banners para projectos" },
  { id: "movimento", title: "Micro-interacções" },
  { id: "assim-nao", title: "Assim não" },
  { id: "recursos", title: "Recursos" },
] as const;

type SectionId = (typeof sections)[number]["id"];

/* ---------- Shared pieces ---------- */

async function Section({
  id,
  title,
  lead,
  children,
}: {
  id: SectionId;
  title: string;
  lead: ReactNode;
  children: ReactNode;
}) {
  const t = await getTranslations();
  const index = sections.findIndex((section) => section.id === id);
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-6 border-b py-14 last:border-b-0 sm:py-20"
    >
      <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase tabular-nums">
        {String(index + 1).padStart(2, "0")} · {t(sections[index]?.title ?? "")}
      </p>
      <h2
        id={`${id}-title`}
        className="mt-4 max-w-3xl font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl"
      >
        {title}
      </h2>
      <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">{lead}</p>
      <div className="mt-10">{children}</div>
    </section>
  );
}

const tileTones = {
  ivory: "border-navy/10 bg-ivory text-navy",
  white: "border-navy/10 bg-white text-navy",
  navy: "border-transparent bg-navy text-ivory",
  lime: "border-transparent bg-lime text-navy",
} as const;

function Tile({
  tone,
  caption,
  className,
  children,
}: {
  tone: keyof typeof tileTones;
  caption?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative grid min-h-52 place-items-center overflow-hidden rounded-xl border p-8",
        tileTones[tone],
        className,
      )}
    >
      {children}
      {caption && (
        <span className="absolute bottom-3 left-4 text-xs font-medium opacity-70">{caption}</span>
      )}
    </div>
  );
}

async function VersionMeta({ name, use }: { name: string; use: string }) {
  const t = await getTranslations();
  return (
    <div className="mt-3">
      <p className="font-semibold">{t(name)}</p>
      <p className="text-sm text-muted-foreground">{t(use)}</p>
    </div>
  );
}

/* ---------- Cover ---------- */

async function Cover() {
  const t = await getTranslations();

  const facts = [
    ["Assinatura", "Ideias que conectam."],
    ["Feito em", "Angola"],
    ["Tipos de letra", "Manrope e Inter"],
    ["Cor de acção", "#B9E769"],
  ] as const;
  return (
    <header className="border-b pt-6 pb-14 sm:pt-10 sm:pb-20">
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>{t("Manual da marca")}</span>
        <span className="rounded-full border bg-card px-2.5 py-0.5 text-xs font-medium">
          v1.0 · 2026
        </span>
      </div>
      <div className="mt-14 sm:mt-20">
        <Logo className="text-[clamp(3rem,11vw,7rem)]" />
      </div>
      <h1 className="mt-8 max-w-2xl font-heading text-xl leading-8 font-medium tracking-tight text-balance sm:text-2xl sm:leading-9">
        {t("Dois módulos que se encontram, e a ligação entre eles em Electric Lime.")}{" "}
        <span className="text-muted-foreground">
          {t("Tudo o que precisa para usar a marca da Plura.")}
        </span>
      </h1>
      <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-5 text-sm">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs tracking-wide text-muted-foreground uppercase">{t(label)}</dt>
            <dd className="mt-1 font-medium">{t(value)}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}

/* ---------- Sections ---------- */

async function SymbolSection() {
  const t = await getTranslations();

  const parts = [
    ["1 · Módulo", "Uma ideia, um produto, uma pessoa. Uma coisa com forma própria."],
    ["2 · Módulo", "Outra, diferente da primeira. Plura vem de plural."],
    ["3 · Elo", "O sítio onde as duas se encontram. É a única parte com cor."],
  ] as const;
  return (
    <Section
      id="simbolo"
      title={t("Dois módulos, um elo")}
      lead={t(
        "O símbolo chama-se Elo. São dois quadrados de cantos redondos que se sobrepõem; a zona em comum é a ideia que os liga. É a assinatura «Ideias que conectam» desenhada.",
      )}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <Tile tone="ivory">
          <LogoMark className="size-32" />
        </Tile>
        <Tile tone="white">
          <MarkAnatomy />
        </Tile>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {parts.map(([title, text]) => (
          <div key={t(title)} className="rounded-xl border bg-card p-5">
            <p className="font-semibold">{t(title)}</p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{t(text)}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

async function LogoSection() {
  const t = await getTranslations();

  return (
    <Section
      id="logotipo"
      title={t("Quatro versões, uma regra de escolha")}
      lead={t(
        "O nome é desenhado, não escrito: letras minúsculas, um só peso de traço e pontas redondas, à medida do símbolo. Escolha a versão pelo fundo e pelo espaço disponível, nesta ordem.",
      )}
    >
      <div className="grid gap-x-4 gap-y-8 md:grid-cols-2">
        <div>
          <Tile tone="ivory">
            <Logo className="text-6xl" />
          </Tile>
          <VersionMeta
            name={t("Horizontal · positiva")}
            use={t("A versão principal: cabeçalhos, documentos, assinaturas.")}
          />
        </div>
        <div>
          <Tile tone="navy">
            <Logo className="text-6xl" />
          </Tile>
          <VersionMeta
            name={t("Horizontal · negativa")}
            use={t("Sobre Midnight Blue e fotografia escura.")}
          />
        </div>
        <div>
          <Tile tone="white">
            <Logo layout="vertical" className="text-7xl" />
          </Tile>
          <VersionMeta name="Vertical" use="Formatos quadrados: avatares, capas, rodapés." />
        </div>
        <div>
          <Tile tone="lime">
            <Logo mono className="text-6xl" />
          </Tile>
          <VersionMeta
            name="Monocromática"
            use={t(
              "Uma cor só: sobre Lime, carimbos, gravação, impressão a uma tinta. O elo fica vazado.",
            )}
          />
        </div>
      </div>
    </Section>
  );
}

async function SpaceSection() {
  const t = await getTranslations();

  const sizes = [
    { label: "16 px", note: "Favicon", px: 16 },
    { label: "24 px", note: "Cabeçalho", px: 24 },
    { label: "40 px", note: "Cartões", px: 40 },
    { label: "64 px", note: "Destaques", px: 64 },
  ];
  return (
    <Section
      id="espaco"
      title={t("Medido com X")}
      lead={t(
        "X é o lado do elo, a zona onde os dois módulos se encontram. À volta do símbolo fica sempre, pelo menos, um X livre de texto, imagens ou margens da página.",
      )}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="grid place-items-center rounded-xl border bg-white p-8">
          <ClearSpace />
        </div>
        <div className="flex flex-col justify-between gap-8 rounded-xl border bg-card p-6">
          <div>
            <h3 className="font-semibold">{t("Tamanhos mínimos")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {t(
                "Abaixo de 16 px o elo deixa de se ler. A versão horizontal não desce dos 20 px de altura.",
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-8">
            {sizes.map((size) => (
              <div key={size.label} className="grid justify-items-start gap-2">
                <span style={{ width: size.px, height: size.px }} className="grid">
                  <LogoMark className="size-full" />
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  <b className="block font-semibold text-foreground">{size.label}</b>
                  {t(size.note)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}

async function ColorSection() {
  const t = await getTranslations();

  const brand = [
    {
      name: "Midnight Blue",
      hex: "#17243A",
      use: "Texto, símbolo, botão principal.",
      chip: "bg-navy text-ivory",
    },
    {
      name: "Soft Ivory",
      hex: "#F4F1EA",
      use: "O fundo de tudo.",
      chip: "bg-ivory text-navy border-b",
    },
    {
      name: "Electric Lime",
      hex: "#B9E769",
      use: "O elo e os momentos de acção.",
      chip: "bg-lime text-navy",
    },
    {
      name: "Coral",
      hex: "#FF795F",
      use: "Acento raro: avisos, destaques editoriais.",
      chip: "bg-coral text-navy",
    },
  ];
  const angola = [
    { name: "Vermelho", hex: "#CC092F", chip: "bg-[#CC092F] text-white" },
    { name: "Preto", hex: "#000000", chip: "bg-black text-white" },
    { name: "Amarelo", hex: "#FFCB00", chip: "bg-[#FFCB00] text-black" },
  ];
  return (
    <Section
      id="cor"
      title={t("Azul, marfim e um toque de lima")}
      lead={t(
        "A interface é Midnight Blue sobre Soft Ivory. O Electric Lime é uma cor de fundo, nunca de texto: sobre marfim não tem contraste para se ler. Fica reservado ao elo e a poucos momentos de acção.",
      )}
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {brand.map((swatch) => (
          <div key={t(swatch.name)} className="overflow-hidden rounded-xl border bg-card">
            <div
              className={cn(
                "flex h-28 items-end p-3 font-heading text-lg font-semibold tracking-tight",
                swatch.chip,
              )}
            >
              {t(swatch.name)}
            </div>
            <div className="grid gap-0.5 p-3 text-xs">
              <code className="font-mono text-foreground">{swatch.hex}</code>
              <span className="text-muted-foreground">{t(swatch.use)}</span>
            </div>
          </div>
        ))}
      </div>

      <h3 className="mt-14 font-heading text-lg font-semibold">{t("Proporção")}</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("Num ecrã típico, o Lime não passa de um vigésimo e o Coral quase não aparece.")}
      </p>
      <div className="mt-5 flex h-16 overflow-hidden rounded-xl border text-xs font-semibold">
        <div className="flex w-[68%] items-end bg-ivory p-2.5 text-navy">Soft Ivory 68%</div>
        <div className="flex w-[25%] items-end bg-navy p-2.5 text-ivory">Midnight Blue 25%</div>
        <div className="flex w-[5%] items-end bg-lime p-2.5 text-navy">
          <span className="sr-only">Electric Lime </span>5%
        </div>
        <div className="flex w-[2%] items-end bg-coral">
          <span className="sr-only">Coral 2%</span>
        </div>
      </div>

      <h3 className="mt-14 font-heading text-lg font-semibold">{t("As cores de Angola")}</h3>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        {t(
          "O vermelho, o preto e o amarelo da bandeira não fazem parte da interface. Aparecem só onde a Plura celebra o que é feito em Angola: nas fitas das placas, no projecto do mês e na margem dos banners.",
        )}
      </p>
      <div className="mt-5 grid grid-cols-3 gap-3 lg:max-w-2xl">
        {angola.map((swatch) => (
          <div key={t(swatch.name)} className="overflow-hidden rounded-xl border bg-card">
            <div className={cn("flex h-20 items-end p-3 text-sm font-semibold", swatch.chip)}>
              {t(swatch.name)}
            </div>
            <code className="block p-3 font-mono text-xs">{swatch.hex}</code>
          </div>
        ))}
      </div>

      <h3 className="mt-14 font-heading text-lg font-semibold">{t("Botões")}</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        {t(
          "A acção principal é Midnight Blue. As restantes recuam para o contorno ou para o texto.",
        )}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border bg-card p-6">
        <Button type="button">{t("Publicar projecto")}</Button>
        <Button type="button" variant="outline">
          {t("Guardar rascunho")}
        </Button>
        <Button type="button" variant="secondary">
          {t("Pré-visualizar")}
        </Button>
        <Button type="button" variant="ghost">
          {t("Cancelar")}
        </Button>
      </div>
    </Section>
  );
}

async function TypeSection() {
  const t = await getTranslations();

  const scale = [
    {
      label: t("Título de página"),
      spec: "Manrope · 36 / 40 · Semibold",
      sample: "Produtos feitos em Angola",
      className: "font-heading text-4xl font-semibold tracking-tight",
    },
    {
      label: t("Título de secção"),
      spec: "Manrope · 20 / 28 · Semibold",
      sample: "Lançamentos desta semana",
      className: "font-heading text-xl font-semibold tracking-tight",
    },
    {
      label: "Corpo",
      spec: "Inter · 16 / 28 · Regular",
      sample: "Descubra, lance e apoie produtos digitais e conheça quem os constrói.",
      className: "text-base leading-7",
    },
    {
      label: "Interface",
      spec: "Inter · 14 / 20 · Medium",
      sample: "Apoiar · Guardar · Partilhar",
      className: "text-sm font-medium",
    },
    {
      label: "Legenda",
      spec: "Inter · 12 / 16 · Regular",
      sample: "Publicado há 3 dias em Luanda",
      className: "text-xs text-muted-foreground",
    },
    {
      label: t("Números"),
      spec: "Inter · tabular-nums",
      sample: "1 024 apoios · #07",
      className: "text-2xl font-semibold tabular-nums",
    },
  ];
  const voice = [
    [
      "Directa",
      "Diga o que acontece. «Projecto publicado», não «O seu projecto foi publicado com sucesso!».",
    ],
    ["Próxima", "Fala com quem constrói, de igual para igual. Sem jargão e sem promessas vazias."],
    [
      "Credível",
      "Números reais, regras à vista. Se algo ainda não existe, dizemos que não existe.",
    ],
  ] as const;
  return (
    <Section
      id="tipografia"
      title={t("Duas letras: Manrope e Inter")}
      lead={t(
        "Manrope nos títulos, com o seu desenho geométrico e aberto. Inter em tudo o resto: texto, botões, formulários. Os números são sempre tabulares, para que os contadores não dancem.",
      )}
    >
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="flex flex-col justify-between overflow-hidden rounded-xl border bg-card p-6">
          <p className="font-heading text-[clamp(5rem,12vw,8rem)] leading-none font-semibold tracking-tighter">
            Aa
          </p>
          <div className="mt-6 space-y-1 text-sm">
            <p className="font-semibold">Manrope · Inter</p>
            <p className="text-muted-foreground">{t("Google Fonts · licença OFL")}</p>
            <p className="pt-3 font-mono text-xs break-all text-muted-foreground">
              ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789 ãçéêõ
            </p>
          </div>
        </div>
        <div className="divide-y rounded-xl border bg-card px-6">
          {scale.map((row) => (
            <div
              key={row.label}
              className="grid gap-2 py-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:items-center sm:gap-6"
            >
              <div className="text-xs text-muted-foreground">
                <b className="block text-sm font-semibold text-foreground">{row.label}</b>
                {row.spec}
              </div>
              <p className={cn("min-w-0 truncate", row.className)}>{t(row.sample)}</p>
            </div>
          ))}
        </div>
      </div>

      <h3 className="mt-14 font-heading text-lg font-semibold">{t("Voz")}</h3>
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {voice.map(([title, text]) => (
          <div key={t(title)} className="rounded-xl border bg-card p-5">
            <p className="font-semibold">{t(title)}</p>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{t(text)}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

async function ProvincesSection() {
  const t = await getTranslations();

  return (
    <Section
      id="provincias"
      title={t("Vinte e uma províncias, três letras")}
      lead={t(
        "Cada província tem uma etiqueta de três letras, desenhada como o resto da interface. Aparece nos filtros, nos perfis e junto de cada projecto, para dizer de onde vem.",
      )}
    >
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">
        {provinces.map((province) => (
          <li
            key={province.key}
            className="flex flex-col items-center gap-2 rounded-xl border bg-card px-2 py-4 text-center"
          >
            <span
              aria-hidden="true"
              className="font-heading text-lg font-bold tracking-wide tabular-nums"
            >
              {province.code}
            </span>
            <span className="text-xs leading-tight font-medium text-muted-foreground">
              {province.name}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 max-w-2xl text-xs text-muted-foreground">
        {t(
          "As siglas são da Plura, não são códigos oficiais. Os contornos de cada província ainda não existem: têm de ser desenhados a partir de dados cartográficos oficiais, e não de memória.",
        )}
      </p>
    </Section>
  );
}

async function BadgesSection() {
  const t = await getTranslations();

  return (
    <Section
      id="distintivos"
      title={t("Medalhas para quem chegou primeiro")}
      lead={t(
        "Os distintivos celebram os primeiros membros e quem mantém o projecto. São redondos, para nunca se confundirem com as placas quadradas dos projectos. Cada um tem um material (diamante, ouro, prata, pedra negra ou esmeralda) e uma entrada animada que só toca no momento da conquista.",
      )}
    >
      <BadgeShowcase />
    </Section>
  );
}

async function PlaquesSection() {
  const t = await getTranslations();

  return (
    <Section
      id="placas"
      title={t("Placas para os projectos")}
      lead={t(
        "As conquistas de um projecto são placas quadradas, com moldura de metal e esmalte. A fita leva as cores da bandeira de Angola. Passe o rato ou toque para ver cada uma ganhar vida.",
      )}
    >
      <PlaqueShowcase />
    </Section>
  );
}

async function CelebrationsSection() {
  const t = await getTranslations();

  return (
    <Section
      id="celebracoes"
      title={t("Momentos para celebrar")}
      lead={t(
        "Quando alguém ou um projecto ganha uma conquista, a Plura pára um instante e faz festa: a peça ganha entra em grande e encaixa no sítio a que pertence. Toca uma só vez, por cima do site, e desliga-se com prefers-reduced-motion.",
      )}
    >
      <CelebrationShowcase />
    </Section>
  );
}

async function BannersSection() {
  const t = await getTranslations();

  return (
    <Section
      id="banners"
      title={t("Banners para levar para fora")}
      lead={t(
        "Um projecto publicado pode mostrar a Plura no seu próprio site. Todos os banners levam uma tira da bandeira de Angola na margem, excepto o de apoios, que leva a contagem.",
      )}
    >
      <BannerShowcase />
    </Section>
  );
}

async function MotionSection() {
  const t = await getTranslations();

  const tokens = [
    ["Pressionar", "200ms", "ease-out", "Desligar um apoio ou favorito"],
    ["Rolar", "350ms", "cubic-bezier(0.3, 1.4, 0.5, 1)", "Contadores"],
    ["Estourar", "450ms", "ease-out", "Ligar um favorito"],
    ["Saltar", "500ms", "cubic-bezier(0.3, 1.6, 0.5, 1)", "Apoiar, logótipo"],
    ["Aterrar", "950ms", "cubic-bezier(0.2, 1.3, 0.4, 1)", "Entrada de um distintivo"],
  ] as const;
  return (
    <Section
      id="movimento"
      title={t("Pequenas festas")}
      lead={t(
        "O movimento recompensa uma acção, nunca a atrasa. As animações só tocam depois de um clique (estado que chega do servidor aparece sem animar) e desligam-se com prefers-reduced-motion.",
      )}
    >
      <MotionShowcase />
      <h3 className="mt-14 font-heading text-lg font-semibold">{t("Tempos e curvas")}</h3>
      <div className="mt-5 overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <thead className="text-xs tracking-wide text-muted-foreground uppercase">
            <tr className="border-b">
              <th scope="col" className="px-4 py-3 font-semibold">
                {t("Nome")}
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                {t("Duração")}
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                {t("Curva")}
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                {t("Onde")}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {tokens.map(([name, duration, curve, where]) => (
              <tr key={t(name)}>
                <th scope="row" className="px-4 py-3 font-semibold">
                  {t(name)}
                </th>
                <td className="px-4 py-3 tabular-nums">{duration}</td>
                <td className="px-4 py-3 font-mono text-xs">{curve}</td>
                <td className="px-4 py-3 text-muted-foreground">{t(where)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

async function DontsSection() {
  const t = await getTranslations();

  const donts: { label: string; node: ReactNode; tone?: string }[] = [
    { label: t("Não esticar nem achatar"), node: <LogoMark className="size-16 scale-x-150" /> },
    { label: t("Não rodar"), node: <LogoMark className="size-16 rotate-[24deg]" /> },
    {
      label: t("Não trocar a cor do elo"),
      node: (
        <svg viewBox="0 0 64 64" className="size-16" fill="currentColor" aria-hidden="true">
          <path d={MARK_PATHS.first} />
          <path d={MARK_PATHS.second} />
          <path d={MARK_PATHS.link} fill="#FF795F" />
        </svg>
      ),
    },
    {
      label: t("Não usar sombras nem efeitos"),
      node: <LogoMark className="size-16 drop-shadow-[0_8px_6px_rgba(0,0,0,0.45)]" />,
    },
    {
      label: t("Não usar sem contraste"),
      node: <LogoMark className="size-16 text-neutral-300" />,
      tone: "bg-neutral-200",
    },
    {
      label: t("Não usar só o contorno"),
      node: (
        <svg
          viewBox="0 0 64 64"
          className="size-16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d={MARK_PATHS.first} />
          <path d={MARK_PATHS.second} />
        </svg>
      ),
    },
    {
      label: t("Não separar os módulos"),
      node: (
        <svg viewBox="-8 -8 80 80" className="size-16" fill="currentColor" aria-hidden="true">
          <path transform="translate(-8 -8)" d={MARK_PATHS.first} />
          <path transform="translate(8 8)" d={MARK_PATHS.second} />
        </svg>
      ),
    },
    {
      label: t("Não escrever o nome noutra letra"),
      node: (
        <span className="inline-flex items-center gap-2 font-serif text-2xl italic">
          <LogoMark className="size-7" />
          Plura
        </span>
      ),
    },
  ];
  return (
    <Section
      id="assim-nao"
      title={t("Assim não")}
      lead={t("O símbolo é simples de propósito: qualquer efeito acrescentado tira-lhe força.")}
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {donts.map((item) => (
          <figure
            key={item.label}
            className="overflow-hidden rounded-xl border border-destructive/30 bg-card"
          >
            <div className={cn("grid h-36 place-items-center bg-white text-navy", item.tone)}>
              {item.node}
            </div>
            <figcaption className="flex items-start gap-2 p-3 text-sm">
              <HugeiconsIcon
                icon={Cancel01Icon}
                className="mt-0.5 size-4 shrink-0 text-destructive"
                aria-hidden
              />
              {item.label}
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-6 flex items-start gap-3 rounded-r-xl border-l-4 border-lime bg-card px-5 py-4 text-sm">
        <HugeiconsIcon icon={Tick02Icon} className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>
          {t(
            "Na dúvida: Midnight Blue sobre Soft Ivory, ou o contrário, com um X de espaço à volta. É sempre a resposta certa.",
          )}
        </p>
      </div>
    </Section>
  );
}

async function ResourcesSection() {
  const t = await getTranslations();

  const files = [
    { name: t("Símbolo"), file: "plura-symbol.png", preview: "bg-white p-10" },
    { name: t("Símbolo · negativo"), file: "plura-symbol-negative.png", preview: "bg-navy p-10" },
    { name: t("Logótipo horizontal"), file: "plura-logo.png", preview: "bg-white p-8" },
    { name: t("Logótipo · negativo"), file: "plura-logo-negative.png", preview: "bg-navy p-8" },
    { name: t("Logótipo vertical"), file: "plura-logo-vertical.png", preview: "bg-white p-6" },
    {
      name: t("Logótipo vertical · negativo"),
      file: "plura-logo-vertical-negative.png",
      preview: "bg-navy p-6",
    },
    { name: t("Logótipo · uma cor"), file: "plura-logo-mono.png", preview: "bg-lime p-8" },
    { name: t("Logótipo · branco"), file: "plura-logo-mono-white.png", preview: "bg-navy p-8" },
    { name: t("Ícone da aplicação"), file: "plura-app-icon.png", preview: "bg-muted p-8" },
  ];
  return (
    <Section
      id="recursos"
      title={t("Leve a marca consigo")}
      lead={t(
        "Descarregue os logótipos em PNG de alta resolução com fundo transparente. Use-os para falar da Plura ou para apontar para um projecto publicado.",
      )}
    >
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {files.map((item) => (
          <li
            key={item.file}
            className="flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card"
          >
            <div className={cn("relative h-40 border-b", item.preview)}>
              <Image
                src={`/brand/${item.file}`}
                alt=""
                width={218}
                height={128}
                unoptimized
                className="size-full object-contain"
              />
            </div>
            <div className="flex flex-1 flex-col gap-3 p-4">
              <div className="min-w-0">
                <p className="font-medium">{item.name}</p>
                <p className="truncate font-mono text-xs text-muted-foreground">{item.file}</p>
              </div>
              <a
                href={`/brand/${item.file}`}
                download
                className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-auto w-full")}
              >
                <HugeiconsIcon icon={Download01Icon} />
                {t("Descarregar")}
                <span className="sr-only"> {item.name}</span>
              </a>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/* ---------- Page ---------- */

async function BrandNav() {
  const t = await getTranslations();

  return (
    <nav aria-label={t("Secções do manual da marca")} className="lg:sticky lg:top-6">
      <p className="mb-3 hidden text-sm font-semibold lg:block">{t("Manual da marca")}</p>
      <ol className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:block lg:space-y-0.5 lg:overflow-visible lg:px-0 lg:pb-0">
        {sections.map((section, index) => (
          <li key={section.id} className="shrink-0">
            <a
              href={`#${section.id}`}
              className="flex gap-3 rounded-md border px-3 py-2 text-sm whitespace-nowrap text-muted-foreground hover:bg-muted hover:text-foreground lg:border-transparent lg:px-2 lg:py-1.5"
            >
              <span className="w-5 tabular-nums opacity-70">
                {String(index + 1).padStart(2, "0")}
              </span>
              {t(section.title)}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export async function BrandPage() {
  const t = await getTranslations();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      <div className="flex h-16 items-center justify-between border-b">
        <Link href="/" aria-label={t("Plura, página inicial")} className="rounded-md">
          <Logo interactive className="text-3xl" />
        </Link>
        <Suspense fallback={null}>
          <LanguageSwitch />
        </Suspense>
      </div>
      <main>
        <Cover />
        <div className="grid gap-6 pt-6 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-12 lg:pt-0">
          <aside className="min-w-0 lg:pt-14">
            <BrandNav />
          </aside>
          <div className="min-w-0">
            <SymbolSection />
            <LogoSection />
            <SpaceSection />
            <ColorSection />
            <TypeSection />
            <ProvincesSection />
            <BadgesSection />
            <PlaquesSection />
            <CelebrationsSection />
            <BannersSection />
            <MotionSection />
            <DontsSection />
            <ResourcesSection />
          </div>
        </div>
      </main>
    </div>
  );
}
