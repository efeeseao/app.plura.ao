/* eslint-disable no-console -- a command-line tool: printing is its job */
// Reviews a submitted project until the administration area exists.
//
//   pnpm project:review                      lists what is waiting
//   pnpm project:review <slug> approve
//   pnpm project:review <slug> changes "what to fix"
//   pnpm project:review <slug> reject "why"
import pg from "pg";

const [slug, decision, note] = process.argv.slice(2);
const outcomes = { approve: "published", changes: "changes-requested", reject: "rejected" };

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  if (!slug) {
    const { rows } = await client.query(
      `select slug, name, "submittedAt" from project where status = 'in-review' order by "submittedAt"`,
    );
    console.log(rows.length === 0 ? "Nothing is waiting for review." : "Waiting for review:");
    for (const row of rows) {
      console.log(`  ${row.slug}  ${row.name}  (${row.submittedAt.toISOString().slice(0, 16)})`);
    }
  } else if (!(decision in outcomes)) {
    console.error("Say what to do: approve, changes or reject.");
    process.exitCode = 1;
  } else if (decision !== "approve" && !note) {
    // A project is never sent back without a reason.
    console.error(`Give the reason: pnpm project:review ${slug} ${decision} "the reason"`);
    process.exitCode = 1;
  } else {
    const { rowCount } = await client.query(
      `update project
          set status = $2,
              "reviewNote" = $3,
              "publishedAt" = case when $2 = 'published' then coalesce("publishedAt", now()) else "publishedAt" end,
              "updatedAt" = now()
        where slug = $1 and status = 'in-review'`,
      [slug, outcomes[decision], decision === "approve" ? null : note],
    );
    if (rowCount === 0) {
      console.error(`No project with the address "${slug}" is waiting for review.`);
      process.exitCode = 1;
    } else {
      console.log(`${slug}: ${outcomes[decision]}`);
    }
  }
} finally {
  await client.end();
}
