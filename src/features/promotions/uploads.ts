import "server-only";

import { createUploadthing } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";

import { limitReached } from "@/features/auth/limiter";
import { getCurrentUser } from "@/lib/session";

const f = createUploadthing();

/** Raster images only. SVG is left out: it can carry scripts. */
const picture = { maxFileSize: "2MB", maxFileCount: 1 } as const;

export const promotionRoutes = {
  /**
   * The image of a promotion or the logo of a sponsor. It is only stored:
   * the form that asked for it keeps the address and saves it with the rest.
   */
  promotionImage: f({ "image/jpeg": picture, "image/png": picture, "image/webp": picture })
    .middleware(async () => {
      const user = await getCurrentUser();
      if (user?.role !== "admin") {
        // eslint-disable-next-line @typescript-eslint/only-throw-error -- UploadThing shows only its own error type to the client
        throw new UploadThingError("Só a administração envia estas imagens.");
      }
      if (await limitReached("project-upload", user.email)) {
        // eslint-disable-next-line @typescript-eslint/only-throw-error -- as above
        throw new UploadThingError("Demasiados envios. Tente outra vez mais tarde.");
      }
      return {};
    })
    .onUploadComplete(({ file }) => ({ url: file.ufsUrl, key: file.key })),
};
