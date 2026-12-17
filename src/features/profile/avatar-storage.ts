import "server-only";

import { UTApi } from "uploadthing/server";

import { env } from "@/lib/env";

/** Removes an uploaded photo. A failure is logged, never shown: the file is already unreferenced. */
export async function deleteAvatarFile(key: string): Promise<void> {
  const token = env().UPLOADTHING_TOKEN;
  if (!token) {
    return;
  }
  try {
    await new UTApi({ token }).deleteFiles(key);
  } catch (error) {
    console.error("Could not delete an old profile photo", error);
  }
}
