import { generateReactHelpers } from "@uploadthing/react";

import type { UploadRouter } from "@/features/profile/avatar-upload";

export const { useUploadThing } = generateReactHelpers<UploadRouter>();
