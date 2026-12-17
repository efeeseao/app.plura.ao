import { getPublicProfile } from "@/features/profile/queries";
import { ogCard } from "@/lib/og";

/** The card for a link to a public profile. A hidden one has none. */
export async function GET(_request: Request, { params }: RouteContext<"/og/perfil/[username]">) {
  const { username } = await params;
  const profile = /^[a-z0-9_]{1,40}$/i.test(username) ? await getPublicProfile(username) : null;
  if (!profile || profile.hidden) {
    return new Response(null, { status: 404 });
  }
  return ogCard(
    {
      eyebrow: `@${profile.username}`,
      title: profile.name,
      text: profile.headline ?? "Membro da Plura.",
    },
    3600,
  );
}
