import { UTApi } from "uploadthing/server";

import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { getCurrentUser } from "@/lib/session";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const token = env().UPLOADTHING_TOKEN;
  if (!token || !/^[\w.-]{1,128}$/.test(key)) {
    return new Response(null, { status: 404, headers });
  }
  const project = await db().project.findFirst({
    where: { OR: [{ logoKey: key }, { images: { some: { key } } }] },
    select: { status: true, ownerId: true },
  });
  if (!project) {
    return new Response(null, { status: 404, headers });
  }
  if (project.status !== "published") {
    const viewer = await getCurrentUser();
    if (!viewer || (viewer.id !== project.ownerId && viewer.role === "user")) {
      return new Response(null, { status: 404, headers });
    }
  }
  const { ufsUrl } = await new UTApi({ token }).generateSignedURL(key, { expiresIn: 60 });
  return new Response(null, { status: 307, headers: { ...headers, Location: ufsUrl } });
}
