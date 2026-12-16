/* eslint-disable no-console -- a command-line tool: printing is its job */
// Moderates comments until the administration area exists.
//
//   pnpm comment:moderate                 lists the reported comments
//   pnpm comment:moderate <id> hide       takes it out of the conversation (reversible)
//   pnpm comment:moderate <id> show       puts a hidden comment back
//   pnpm comment:moderate <id> delete     removes it for good, with its replies
import pg from "pg";

const [id, decision] = process.argv.slice(2);
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

const recount = (projectId) =>
  client.query(
    `update project set "commentCount" = (
       select count(*) from project_comment
       where "projectId" = $1 and status = 'visible' and "deletedAt" is null
     ) where id = $1`,
    [projectId],
  );

try {
  if (!id) {
    const { rows } = await client.query(
      `select c.id, c.status, left(c.body, 90) as body, p.slug,
              count(r.*)::int as reports, string_agg(distinct r.reason, ', ') as reasons
         from comment_report r
         join project_comment c on c.id = r."commentId"
         join project p on p.id = c."projectId"
        group by c.id, p.slug
        order by count(r.*) desc, c."createdAt"`,
    );
    console.log(rows.length === 0 ? "No comment has been reported." : "Reported comments:");
    for (const row of rows) {
      console.log(`  ${row.id}  [${row.status}]  ${row.reports}x (${row.reasons})  ${row.slug}`);
      console.log(`      ${row.body.replace(/\s+/g, " ")}`);
    }
  } else if (!["hide", "show", "delete"].includes(decision)) {
    console.error("Say what to do: hide, show or delete.");
    process.exitCode = 1;
  } else {
    const found = await client.query(`select "projectId" from project_comment where id = $1`, [id]);
    if (found.rowCount === 0) {
      console.error(`There is no comment ${id}.`);
      process.exitCode = 1;
    } else {
      if (decision === "delete") {
        await client.query(`delete from project_comment where id = $1`, [id]);
      } else {
        await client.query(`update project_comment set status = $2 where id = $1`, [
          id,
          decision === "hide" ? "hidden" : "visible",
        ]);
      }
      await recount(found.rows[0].projectId);
      console.log(`Done: ${decision} ${id}.`);
    }
  }
} finally {
  await client.end();
}
