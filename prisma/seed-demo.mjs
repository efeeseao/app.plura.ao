/* eslint-disable no-console -- this command reports what it inserted */
import { hashPassword } from "better-auth/crypto";
import pg from "pg";

import {
  availableArchive,
  demoCarouselSlides,
  demoContent,
  demoEmail,
  demoId,
  demoMemberBadges,
  demoPeople,
} from "./demo-fixtures.mjs";

const seedKey = "demo-seed:plura:v1";
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Set DATABASE_URL before running the demo seed.");
  process.exit(1);
}
const password = process.env.PLURA_DEMO_PASSWORD;
if (password && password.length < 12) {
  console.error("PLURA_DEMO_PASSWORD must have at least 12 characters.");
  process.exit(1);
}

const db = new pg.Client({ connectionString, connectionTimeoutMillis: 10_000 });
let tableInProgress;

try {
  await db.connect();
  await db.query("begin");
  await db.query("select pg_advisory_xact_lock(hashtext($1)::bigint)", [seedKey]);
  const seeded = await db.query("select value from setting where key = $1", [seedKey]);
  if (seeded.rowCount) {
    const slides = demoCarouselSlides(new Date());
    const { rows } = await db.query("select id from promotion where id = any($1::text[])", [
      slides.map(({ id }) => id),
    ]);
    const existingIds = new Set(rows.map(({ id }) => id));
    const missing = slides.filter(({ id }) => !existingIds.has(id));
    await insert("promotion", missing);
    await db.query("commit");
    console.log(
      `Plura demo data is already installed. Added ${missing.length} missing carousel slides.`,
    );
  } else {
    const [{ now, first_announcement, latest_closed }] = (
      await db.query(`
      select now() as now,
        (select min("publishedAt") from announcement where status = 'published') as first_announcement,
        (select max("startsAt") from ranking_week) as latest_closed
    `)
    ).rows;
    const { rows: occupied } = await db.query(`
      select key from ranking_week
      union
      select "weekKey" as key from announcement where "weekKey" is not null
    `);
    const archive = availableArchive(
      now,
      latest_closed,
      first_announcement,
      occupied.map(({ key }) => key),
    );
    const {
      rows: [staff],
    } = await db.query(`
      select id, name from "user"
      where role = 'admin' and "bannedAt" is null
      order by "createdAt", id limit 1
    `);
    const demo = demoPeople(now, archive);
    await insert(
      "user",
      demo.map(({ user }) => user),
    );
    await insert(
      "profile",
      demo.map(({ profile }) => profile),
    );
    const onboarded = await insert(
      "onboarding",
      demo.map(({ onboarding }) => onboarding),
      ["userId", "memberNumber"],
    );
    await insert("user_badge", demoMemberBadges(demo, onboarded, now));
    if (password) {
      const userId = demo[0].user.id;
      await insert("account", [
        {
          id: demoId("credential", "ana"),
          accountId: userId,
          providerId: "credential",
          userId,
          password: await hashPassword(password),
          createdAt: now,
          updatedAt: now,
        },
      ]);
    }

    const content = demoContent(demo, now, archive, staff);
    for (const [table, rows] of Object.entries(content)) {
      await insert(table, rows);
    }
    await insert("setting", [{ key: seedKey, value: now.toISOString(), updatedAt: now }]);
    await db.query("commit");
    console.log("Plura demo data inserted.");
    console.log(
      JSON.stringify(
        {
          members: demo.length,
          projects: content.project.length,
          published: content.project.filter(({ status }) => status === "published").length,
          ratings: content.project_rating.length,
          comments: content.project_comment.length,
          announcements: content.announcement.length,
          archivedRanking: archive.key,
          demoLogin: password ? demoEmail("ana") : null,
        },
        null,
        2,
      ),
    );
  }
} catch (error) {
  await db.query("rollback").catch(() => undefined);
  const stage = tableInProgress ? ` while inserting ${tableInProgress}` : "";
  const code = error && typeof error === "object" && "code" in error ? ` (${error.code})` : "";
  console.error(
    `The Plura demo seed failed${stage}${code}.`,
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
} finally {
  await db.end();
}

function identifier(name) {
  return `"${name.replaceAll('"', '""')}"`;
}

/** All identifiers come from the fixture definitions. PostgreSQL receives every value separately. */
async function insert(table, rows, returning = []) {
  if (rows.length === 0) return [];
  tableInProgress = table;
  const columns = Object.keys(rows[0]);
  const values = [];
  const slots = rows.map(
    (row) =>
      `(${columns
        .map((column) => {
          if (!Object.hasOwn(row, column))
            throw new Error(`Missing fixture field ${table}.${column}`);
          return `$${values.push(row[column])}`;
        })
        .join(", ")})`,
  );
  const output = returning.length ? ` returning ${returning.map(identifier).join(", ")}` : "";
  const result = await db.query(
    `
    insert into ${identifier(table)} (${columns.map(identifier).join(", ")})
    values ${slots.join(", ")}${output}
  `,
    values,
  );
  return result.rows;
}
