import { type NextRequest } from "next/server";
import { createRouteHandler } from "uploadthing/next";

import { getUploadRouter } from "@/features/profile/avatar-upload";
import { env } from "@/lib/env";

// Created on the first request, so a build needs no token.
let handlers: ReturnType<typeof createRouteHandler> | undefined;

function handler() {
  handlers ??= createRouteHandler({
    router: getUploadRouter(),
    config: { token: env().UPLOADTHING_TOKEN },
  });
  return handlers;
}

export const GET = (request: NextRequest) => handler().GET(request);
export const POST = (request: NextRequest) => handler().POST(request);
