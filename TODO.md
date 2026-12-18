# What is left to build

Flows that were left out of the first phase on purpose. Each one is described
so that someone can pick it up without having been in the earlier
conversations. Read the README first: the conventions there (Server Actions,
`pageMeta`, `RemoteImage`, toasts, the audit log, no dashes in text) apply to
everything below.

How to take one:

1. Open an issue naming the flow, and say what you will leave out.
2. Build that flow only, with its tests, on a branch from `develop`.
3. Every rule that decides something goes in a `rules.ts` with unit tests,
   free of database and clock, as the existing features do.
4. Text shown to people is in Portuguese as written in Angola ("projecto",
   "acção"), and addresses the person formally.

The order below is the suggested order. Opportunities and organizations
depend on each other; the rest are independent.

---

## 1. Organizations

**Why.** Companies, incubators, universities and public bodies are the other
half of the ecosystem. Today a project can only belong to a person. An
organization page says who is behind a group of projects and, later, who
publishes an opportunity.

**First delivery: informative pages only.** No member management and no
verification yet.

- **Data.** `Organization`: name, slug, logo (UploadThing), description,
  country, province (when in Angola), website, public contact email, type,
  status, who created it. Types: startup, company, incubator, accelerator,
  investor, university, government, non-profit, community.
  `ProjectOrganization` joins a project to an organization.
- **Who creates one.** Any member, through a form like the project editor,
  shorter. It goes through the same review switch as projects, with its own
  queue in the administration.
- **Linking a project.** The project owner asks to link; the person who
  manages the organization page accepts. Nothing is public before that, the
  same rule as creator credits (`ProjectCredit`).
- **Pages.** `/organizacoes` (list with search and filter by type and
  country), `/organizacoes/[slug]` (page, linked projects, and later its
  opportunities). Add both to the sitemap, to `llms.txt`, and give the page
  `Organization` structured data.
- **Moderation.** Report, hide and audit as for projects. Reuse
  `src/features/reports` by adding a target type.
- **Rules to keep.** What the page says is declared by whoever wrote it and
  is shown as such. A "verified" mark does not exist until verification
  does.

**Later, as separate flows.** Several managers per organization with roles;
verification by the team (domain email or document); a Business plan.

**Done when.** A member creates an organization, the team approves it, a
project owner links a project and the manager accepts, and the public page
shows it, with tests for the link rules.

---

## 2. Opportunities

**Why.** Projects already say what they are looking for ("Pedidos do
projecto": investment, mentoring, testers). Opportunities are the other side:
what organizations offer. This is the fourth priority of the business
document and its first delivery after launch.

**Depends on.** Organizations, because every opportunity belongs to one.

- **Data.** `Opportunity`: title, description, organization, type, country
  and place (or "online"), opens at, deadline, official website, eligibility
  criteria, status. Types: event, hackathon, grant, contest, acceleration,
  incubation, internship, job, funding, training.
- **Life cycle.** Draft, in review, published, closed, rejected, hidden. It
  closes by itself when the deadline passes: do it the way featured periods
  end (`closeEndedFeatures`, called from the daily scheduler and on visit),
  and keep the page readable after closing, marked as closed.
- **Who publishes.** Whoever manages the organization. It goes through
  review, with a switch of its own in the administration.
- **Pages.** `/oportunidades` with filters by type, country, province and
  "still open"; `/oportunidades/[slug]`; a section on the organization page.
  Structured data: `Event` for events, `JobPosting` for jobs only when every
  required field is present.
- **Matching, the point of the feature.** On a project page, show open
  opportunities whose type answers one of the project's requests (funding
  for "investment", acceleration and incubation for "mentoring", and so on).
  Write the mapping as a table in `rules.ts` with tests.
- **Counting.** Views and clicks to the official website, with the existing
  `promotion_hit` approach: once per visitor per day, team and bots left
  out. "Interactions with opportunities" is one of the indicators in the
  business document.
- **Rules to keep.** An opportunity is never a paid placement. Sponsored
  programmes are a separate thing and are labelled as sponsored.

**Done when.** An organization publishes an opportunity, it shows in the
list and on matching project pages, it closes by itself at the deadline, and
the closing rule and the matching table have tests.

---

## 3. Following projects and creators

**Why.** Today a member comes back only if they remember to. Following gives
them a reason, and gives the weekly summary (next flow) its content.

- **Data.** `Follow`: follower, target type (project or person), target id,
  created at. Unique per follower and target. Nobody follows themselves or
  their own project.
- **What a follower gets.** A notification (the bell, `Notification`) when a
  followed project publishes an announcement or earns a badge, and when a
  followed person publishes a project. Never for edits, votes or comments.
- **Where.** A "Seguir" button on the project page and on the profile, with
  the same pending behaviour as votes: clicking while signed out asks to
  sign in and follows on return (`PENDING_VOTE_COOKIE` is the model).
  A page `/a-seguir` with what the person follows and the latest from each.
- **Counts.** The number of followers is public on the page. The list of
  who follows is not, in the first delivery.
- **Preferences.** One switch per kind of notification in
  `/definicoes/preferencias`, on by default.
- **Rules to keep.** Following does not count for the ranking and is not a
  vote. Hiding an account removes its follows from public counts without
  deleting them, as with votes.

**Done when.** Following works signed in and signed out, the notifications
arrive for the three events and no others, and the counts ignore hidden
accounts, with tests.

---

## 4. Weekly summary by email

**Why.** The weekly ranking is the editorial engine of the site. An email
each week brings people back to it.

**Better after.** Following, so that the summary can be personal. It can be
built before, with the general part only.

- **Content.** The week that just closed: the first three places with their
  supports; new projects published; for a creator, their own numbers for the
  week (views, clicks, supports, from the creator metrics); with following,
  news from what they follow. A week with nothing to say sends nothing.
- **When.** Monday morning in Luanda, after the week closes. Add a second
  schedule in `vercel.json` and a route beside `/api/cron/ranking`, guarded
  by `CRON_SECRET` the same way.
- **Consent.** Off unless the person turns it on, in
  `/definicoes/preferencias` and with a question at the end of onboarding.
  Every email carries a link that turns it off in one click, without signing
  in: a signed token per person, checked in constant time.
- **Sending.** In batches with `sendEmails` (100 per call). Record per
  person which week was sent, so that a retry never sends twice; the
  waiting list notice (`notifyWaitlist`) shows the pattern of marking first
  and undoing on failure.
- **Format.** Plain text first, like every other email of the site. HTML is
  a later decision.
- **Rules to keep.** Featured and sponsored projects appear in the summary
  only if labelled, and never inside the ranking part.

**Done when.** A person who opted in receives one email for a closed week,
never two, can leave with one click, and an empty week sends nothing, with
tests for what goes in the summary.

---

## 5. Exports

**Why.** The first conversation with a partner or a funder asks for numbers.
Exports are also the raw material for reports about the ecosystem.

**Already there.** The waiting list as CSV
(`src/app/admin/lista-de-espera/exportar/route.ts`). Reuse its `cell`
function, which stops a spreadsheet from running a cell as a formula: move
it to `src/lib/csv.ts` with tests.

- **What to export**, each as a CSV for administrators only:
  - Projects: name, address, categories, stage, availability, country,
    province, requests, published at, supports, comments.
  - Ranking: one closed week, or all of them, with place, project and
    supports as recorded at closing.
  - Members: member number, joined at, country, province, declared profiles
    and goals. **No name, no email, no username**: this file is for
    aggregate work.
  - Acquisition: answers to "how did you find us" by month.
- **Where.** A page "Exportar" in the administration with one button per
  file and a date range where it makes sense.
- **Safety.** Every download is written to the audit log with who and what.
  Large files are streamed, not built in memory. To anyone who is not an
  administrator the addresses answer "not found".
- **Rules to keep.** Nothing private leaves in an export: the public
  profile is the limit of what can be tied to a person. A file with emails
  (the waiting list is the only one) says so on the button.

**Done when.** Each file downloads for an administrator, is refused to
everyone else, opens cleanly in a spreadsheet with accents intact, and each
download is in the audit log.

---

## Smaller things

Smaller items from the business document:

- [x] **Algorithmic feed.** The "Para si" sort suggests published projects
      from the categories a member has saved or supported. Falls back to the
      latest projects when there is no history.
- [x] **Star ratings.** Members can give a published project one rating
      from 1 to 5 stars, change it or withdraw it. Project cards show the
      average and the number of ratings. Members can add a private comment
      to their rating, which the owner can read after receiving a notification.
- [x] **Public numbers on the home page.** Show visits counted once per
      visitor per day and the number of known countries of origin.
- [x] **Synonyms in search.** Match app and aplicação, and IA and inteligência
      artificial, including searches that combine them with other terms.
- [x] **Origin tag on outgoing links.** Let a creator opt in to
      `utm_source=plura` and see the resulting links in the project editor.
- [x] **"Dar feedback" on ideas.** Offer a button that jumps to the comment
      box for ideas without a primary link.
- [x] **Reminders to keep a project current.** Notify the owner after 90
      days without a change to the public details or confirmation, and let them
      confirm the details in the project editor.
- [x] **English on public pages.** Portuguese keeps the original URLs, and
      English is available under `/en` through the language selector.
- **Involvement of AI in the project.** An optional field the document
  allows and the editor does not have.

## Decided against, for now

So that nobody builds them by mistake: private chat, a forum, payments inside the platform, a public API.
