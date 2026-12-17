import "server-only";

import { UTApi } from "uploadthing/server";

import { env } from "@/lib/env";

/** Removes uploaded files. A failure is logged, never shown: the files are already unreferenced. */
export async function deleteFiles(keys: (string | null)[]): Promise<void> {
  const token = env().UPLOADTHING_TOKEN;
  const present = keys.filter((key): key is string => Boolean(key));
  if (!token || present.length === 0) {
    return;
  }
  try {
    await new UTApi({ token }).deleteFiles(present);
  } catch (error) {
    console.error("Could not delete project files", error);
  }
}
