import { SiteDocument } from "@/components/site-document";

export { metadata, viewport } from "@/components/site-document";

export default function AccountLayout({ children }: LayoutProps<"/">) {
  return <SiteDocument locale="pt">{children}</SiteDocument>;
}
