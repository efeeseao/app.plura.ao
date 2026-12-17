import { generateReactHelpers } from "@uploadthing/react";

import type { UploadRouter } from "@/features/profile/avatar-upload";

export const { useUploadThing } = generateReactHelpers<UploadRouter>();

/** The image types Plura accepts everywhere. Never SVG: it can carry scripts. */
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
