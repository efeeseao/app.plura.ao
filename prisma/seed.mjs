/* eslint-disable no-console -- a command-line tool: printing is its job */
// Creates the first administrator, from ADMIN_EMAIL and ADMIN_PASSWORD in .env.
//
//   pnpm db:seed
//
// Safe to run again: an account that already exists is only given the
// administrator role. Its password and everything else are left alone.
import { randomUUID } from "node:crypto";

import { hashPassword } from "better-auth/crypto";
import pg from "pg";

const MIN_PASSWORD_LENGTH = 12;
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const name = process.env.ADMIN_NAME?.trim() || "Administração Plura";

if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error("Set ADMIN_EMAIL in .env to the administrator's email address.");
  process.exit(1);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const existing = await client.query(`select id, role from "user" where email = $1`, [email]);
  if (existing.rowCount > 0) {
    const user = existing.rows[0];
    if (user.role === "admin") {
      console.log(`${email} is already an administrator. Nothing to do.`);
    } else {
      await client.query("begin");
      await client.query(`update "user" set role = 'admin', "updatedAt" = now() where id = $1`, [
        user.id,
      ]);
      await audit(user.id, "role.changed", "Papel: administrador (seed)");
      await client.query("commit");
      console.log(`${email} already had an account: it is now an administrator.`);
    }
  } else if (!password || password.length < MIN_PASSWORD_LENGTH) {
    console.error(
      `There is no account for ${email} yet. Set ADMIN_PASSWORD in .env ` +
        `(at least ${MIN_PASSWORD_LENGTH} characters) to create it. ` +
        `It was read with ${password?.length ?? 0}: put it in double quotes if it has a # or a space.`,
    );
    process.exitCode = 1;
  } else {
    const id = randomUUID();
    await client.query("begin");
    // The email counts as verified: whoever holds .env already controls the installation.
    await client.query(
      `insert into "user" (id, name, email, "emailVerified", role, "createdAt", "updatedAt")
       values ($1, $2, $3, true, 'admin', now(), now())`,
      [id, name, email],
    );
    await client.query(
      `insert into account (id, "accountId", "providerId", "userId", password, "createdAt", "updatedAt")
       values ($1, $2, 'credential', $2, $3, now(), now())`,
      [randomUUID(), id, await hashPassword(password)],
    );
    await audit(id, "role.changed", "Conta de administrador criada (seed)");
    await client.query("commit");
    console.log(`Created the administrator ${email}. Sign in at /entrar.`);
    console.log("Now remove ADMIN_PASSWORD from .env: it is no longer needed.");
  }
} catch (error) {
  await client.query("rollback").catch(() => undefined);
  console.error("The seed failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await client.end();
}

/** The seed acts for the team too, so it leaves the same trace. */
function audit(userId, action, reason) {
  return client.query(
    `insert into audit_log (id, "actorId", "actorName", action, "targetType", "targetId", "targetLabel", reason)
     values ($1, null, 'Seed', $2, 'user', $3, $4, $5)`,
    [randomUUID(), action, userId, email, reason],
  );
}
