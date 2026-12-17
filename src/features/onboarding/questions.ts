import {
  type FoundUsBy,
  type Objective,
  type Profile,
  type Residence,
} from "@/features/onboarding/schema";

interface Option<T extends string> {
  value: T;
  label: string;
}

export const profileOptions: Option<Profile>[] = [
  { value: "student", label: "Estudante" },
  { value: "technology-professional", label: "Profissional de tecnologia" },
  { value: "founder", label: "Fundador ou empreendedor" },
  { value: "investor", label: "Investidor ou mentor" },
  { value: "company", label: "Empresa" },
  { value: "institution", label: "Instituição" },
];

export const objectiveOptions: Option<Objective>[] = [
  { value: "discover-products", label: "Descobrir novos produtos" },
  { value: "launch-product", label: "Lançar o meu próprio produto" },
  { value: "networking", label: "Conhecer outras pessoas que constroem" },
  { value: "explore", label: "Apenas explorar" },
];

export const residenceOptions: Option<Residence>[] = [
  { value: "angola", label: "Em Angola" },
  { value: "diaspora", label: "Na diáspora" },
];

export const foundUsByOptions: Option<FoundUsBy>[] = [
  { value: "social-media", label: "Redes sociais ou WhatsApp" },
  { value: "friends", label: "Amigos ou colegas" },
  { value: "event", label: "Evento ou conferência" },
  { value: "online-search", label: "Pesquisa online" },
];

export const stepTitles = [
  "Com que perfis se identifica?",
  "O que procura na Plura?",
  "Onde vive?",
  "Como conheceu a Plura?",
] as const;
