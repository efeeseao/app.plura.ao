/* eslint-disable no-console -- reports migration counts without printing keys or URLs */
import pg from "pg";
import { UTApi } from "uploadthing/server";

const apply = process.argv.includes("--apply");
const { DATABASE_URL, UPLOADTHING_TOKEN } = process.env;

if (!DATABASE_URL || (apply && !UPLOADTHING_TOKEN)) {
  console.error("Set DATABASE_URL and, with --apply, UPLOADTHING_TOKEN.");
  process.exit(1);
}

function isUploadThingFile(url, key) {
  if (!key || !/^[\w.-]{1,128}$/.test(key)) {
    return false;
  }
  const address = URL.parse(url ?? "");
  if (!address || address.protocol !== "https:") {
    return false;
  }
  const host = address.hostname;
  return (
    (host.endsWith(".ufs.sh") || host === "utfs.io") &&
    address.pathname === `/f/${encodeURIComponent(key)}`
  );
}

const db = new pg.Client({ connectionString: DATABASE_URL, connectionTimeoutMillis: 10_000 });

try {
  await db.connect();
  const { rows } = await db.query(`
    SELECT id, "logoKey" AS key, "logoUrl" AS url, 'logo' AS kind
    FROM project WHERE "logoKey" IS NOT NULL AND "logoUrl" LIKE 'https://%'
    UNION ALL
    SELECT id, key, url, 'image' AS kind
    FROM project_image WHERE url LIKE 'https://%'
  `);
  const files = rows.filter(({ key, url }) => isUploadThingFile(url, key));
  console.log(`Found ${files.length} legacy UploadThing project media references.`);
  if (apply) {
    const storage = new UTApi({ token: UPLOADTHING_TOKEN });
    let changed = 0;
    let failed = 0;
    for (const { id, key, url, kind } of files) {
      try {
        const { success } = await storage.updateACL(key, "private");
        if (!success) {
          failed++;
          continue;
        }
        const result = await db.query(
          kind === "logo"
            ? 'UPDATE project SET "logoUrl" = $1 WHERE id = $2 AND "logoKey" = $3 AND "logoUrl" = $4'
            : "UPDATE project_image SET url = $1 WHERE id = $2 AND key = $3 AND url = $4",
          [`/api/project-media/${encodeURIComponent(key)}`, id, key, url],
        );
        changed += result.rowCount;
      } catch {
        failed++;
      }
    }
    console.log(`Updated ${changed} references. ${failed} could not be migrated.`);
    if (failed) {
      process.exitCode = 1;
    }
  }
} catch {
  console.error("Could not read the project media references.");
  process.exitCode = 1;
} finally {
  await db.end();
}
