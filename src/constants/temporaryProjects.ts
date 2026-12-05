/**
 * Temporary Project Context: Community Library (Supabase Full-Stack Assignment)
 * NOTE: Marked as temporary so it can be cleanly removed later.
 */

export interface DetailedProject {
  name: string;
  stack: string;
  highlights: string[];
  detailedContext: string;
}

export const TEMPORARY_PROJECTS: DetailedProject[] = [
  {
    name: 'Community Library (Supabase Full-Stack Assignment)',
    stack: 'Supabase, PostgreSQL, PostgREST, Row Level Security (RLS), PL/pgSQL Triggers, Deno Edge Functions, TypeScript, Vanilla HTML/CSS/JS',
    highlights: [
      'Debugged and fixed broken PostgreSQL migrations (table creation order, column typo ratng->rating, silent RLS lockout on books, and Supabase default schema privilege grants).',
      'Designed a race-condition-safe book reservations queue (migration_002.sql) using partial unique indexes (uq_reservations_open_member_book) and PL/pgSQL triggers with FOR UPDATE SKIP LOCKED.',
      'Built and deployed a Deno Edge Function (popular-books) using service_role to aggregate private loan counts across RLS-protected rows, with alphabetical tie-breaking, CORS, and HTTP method validation.',
      'Created a zero-dependency standalone index.html (file:// compatible) fetching live data via REST and Edge Functions with XSS-safe DOM rendering (textContent).',
    ],
    detailedContext: `# Temporary Project Context: Community Library (Supabase Full-Stack Assignment)

1. Environment & Live Endpoints:
- Platform: Supabase (PostgreSQL + PostgREST Data API + Deno Edge Functions)
- Project Ref: pppcglpxlywewqhhmxtb
- Project URL: https://pppcglpxlywewqhhmxtb.supabase.co
- Live Edge Function URL: https://pppcglpxlywewqhhmxtb.supabase.co/functions/v1/popular-books
- Public Client Key Used in index.html: Supabase legacy anon JWT (safe for public browser use; never use service_role in client code).

2. Repository Files Created / Modified:
- migration.sql: Fixed Part 1 database schema, RLS policies, grants, seed data, and verification block.
- migration_002.sql: Part 2 reservations feature migration, partial unique index, database triggers, RLS policies, grants, and verification block.
- supabase/functions/popular-books/index.ts: Part 3 Deno Edge Function returning top 3 most borrowed books as JSON.
- supabase/config.toml: Sets [functions.popular-books] verify_jwt = false.
- index.html: Part 4 zero-dependency standalone HTML file (file:// compatible) displaying popular books and the full catalogue.
- notes.md: Part 5 plain-language summary of bugs found, design choices, and challenges.

3. Part 1 — migration.sql (Bugs Found, Fixed, and Verified):
Three Bugs in migration_broken.sql:
- Bug 1: Table Creation Order (loans before books). loans declared "book_id uuid not null references books(id) on delete cascade" before books existed (ERROR: relation "books" does not exist). Fix: Moved the books table definition ahead of loans.
- Bug 2: Column Typo in loans (ratng vs rating). loans defined column ratng int while the table constraint wrote "check (rating between 1 and 5)" (ERROR: column "rating" does not exist). Fix: Renamed ratng to rating.
- Bug 3: Silent Row Level Security Lockout on books (+ Schema Default GRANT Issue). "alter table books enable row level security;" was enabled without any "create policy" statement. In PostgreSQL, RLS with zero policies defaults to deny for all non-owner/non-BYPASSRLS roles (anon, authenticated). It produced no SQL error because the verification block ran as postgres (table owner / BYPASSRLS), so all three verification notices printed PASS in the SQL Editor even though external public visitors got 0 rows. Additional discovery: inspecting pg_default_acl and information_schema.role_table_grants revealed public schema default privileges for postgres only granted TRUNCATE, REFERENCES, TRIGGER, MAINTAIN (Dxtm) to anon, authenticated, and service_role—not SELECT, INSERT, UPDATE, DELETE (arwd). Testing with SET LOCAL ROLE anon; returned "permission denied for table books". Fix: Added "create policy books_public_read on books for select using (true);", "grant select on books to anon, authenticated;", "grant select on members, loans to anon, authenticated;" (rows remain hidden from anon by RLS), and "grant all on books, members, loans to service_role;".

Part 1 Schema & Seed Data:
- members: id (uuid PK, gen_random_uuid()), full_name (text not null), email (text not null unique), joined_on (date default current_date), is_active (boolean default true). RLS policy members_own_row: for select using (auth.uid() = id).
- books: id (uuid PK), title (text not null), author (text not null), isbn (text unique), published_year (int), copies_total (int not null default 1). RLS policy books_public_read: for select using (true).
- loans: id (uuid PK), member_id (FK -> members(id) cascade), book_id (FK -> books(id) cascade), borrowed_on (date default current_date), returned_on (date nullable), rating (int, check (rating between 1 and 5)). RLS policy loans_own_rows: for select using (auth.uid() = member_id).
- Indexes: idx_loans_member, idx_loans_book, idx_books_author.
- Seeded rows: 8 books, 3 members (Asha Menon, Ravi Deshpande, Fatima Sheikh), 8 loans: The Guide (R K Narayan) has 3 loans (1 active); Train to Pakistan (Khushwant Singh) has 2 loans (1 active); The White Tiger (Aravind Adiga) has 2 loans (1 active); A Suitable Boy (Vikram Seth) has 1 loan (1 active); remaining 4 books (Midnight's Children, Interpreter of Maladies, The God of Small Things, Em and the Big Hoom) have 0 loans.
- Verification results: SQL notices printed [1/3] three tables created PASS, [2/3] eight books seeded PASS, [3/3] eight loans seeded PASS. Verified as anon via Postgres (SET LOCAL ROLE anon) and live REST API (/rest/v1/<table>): books = 8 rows (HTTP 200), members = 0 rows (HTTP 200), loans = 0 rows (HTTP 200).

4. Part 2 — migration_002.sql (Reservations Feature):
- Table Design (reservations): id (uuid PK default gen_random_uuid()), member_id (uuid not null FK members cascade), book_id (uuid not null FK books cascade), status (text not null default 'open' check (status in ('open', 'notified', 'fulfilled', 'cancelled', 'expired'))), reserved_at (timestamptz not null default now() — chosen over date for exact FIFO queue ordering when multiple members reserve same day), notified_at (timestamptz nullable), fulfilled_at (timestamptz nullable).
- Indexes & Uniqueness Rule: uq_reservations_open_member_book ("create unique index uq_reservations_open_member_book on reservations (member_id, book_id) where status in ('open', 'notified');") prevents duplicate active reservations per member/book at the DB level while allowing re-reservation once fulfilled, cancelled, or expired. idx_reservations_book_queue is a partial index on (book_id, reserved_at) where status = 'open' for fast FIFO queue lookup. idx_reservations_member indexes (member_id).
- Triggers:
  1) trg_reservations_require_active_loan (BEFORE INSERT): calls check_book_out_on_loan_before_reserve() (security definer, set search_path = public). Checks exists (select 1 from loans where book_id = new.book_id and returned_on is null), raising an exception if no copy is out on loan. Design tradeoff: in Part 1 seed data, no book has active_loans >= copies_total (e.g., The Guide has copies_total = 4 and 1 active loan), so checking for an active loan allows reserving seeded books that are out on loan; in a strict physical library where members shouldn't reserve while spare copies sit on the shelf, the condition can be tightened to active_loans >= copies_total.
  2) trg_loans_notify_reservation_on_return (AFTER UPDATE OF returned_on ON loans): calls notify_next_reservation_on_return() (security definer, set search_path = public). When old.returned_on is null and new.returned_on is not null, selects the oldest open reservation (order by reserved_at asc limit 1 for update skip locked) and sets status = 'notified', notified_at = now(). Why FOR UPDATE SKIP LOCKED: prevents race conditions if two copies of the same book are returned concurrently. External email/push can hook in via a Supabase Database Webhook on reservations updates where status = 'notified' triggering an Edge Function.
- RLS & Grants: reservations_own_select (auth.uid() = member_id), reservations_own_insert (with check auth.uid() = member_id), reservations_own_update (using and with check auth.uid() = member_id); grant select, insert, update on reservations to anon, authenticated; grant all to service_role.
- Part 2 Verification: Ran in rolled-back subtransaction (errcode 'P0099') keeping seed data clean. All 4 notices PASS: [1/4] reservations table & RLS PASS, [2/4] unloaned book blocked PASS (Midnight's Children rejected), [3/4] duplicate open blocked PASS (caught unique_violation), [4/4] notified on book return PASS (returned_on update set status = 'notified' and notified_at). Verified anon sees 0 rows via Postgres and REST API (HTTP 200, []).

5. Part 3 — Edge Function popular-books (supabase/functions/popular-books/index.ts):
- Deployed via Supabase CLI with --no-verify-jwt (and verify_jwt = false in supabase/config.toml) so external GET requests work without an Authorization header.
- Handles OPTIONS preflight (204) and CORS headers (Access-Control-Allow-Origin: *, Access-Control-Allow-Methods: GET, OPTIONS, Access-Control-Allow-Headers: authorization, x-client-info, apikey, content-type). Rejects non-GET with HTTP 405 JSON {"error": "Method not allowed. Use GET."}.
- Reads SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from Deno.env.get(...) (500 JSON if missing). Uses SUPABASE_SERVICE_ROLE_KEY because loans is private under RLS (auth.uid() = member_id), so anon cannot aggregate borrow counts across all members; Edge Function reads loans?select=book_id,books(title,author) server-side via PostgREST with service_role, aggregates in memory, and returns only safe public summary data.
- Sorting & Tie-Breaking: Sorts descending by borrow_count, then alphabetically by title (a.title.localeCompare(b.title)), slices top 3. Because The White Tiger and Train to Pakistan tie at 2 borrows in seed data, alphabetical tie-breaking returns: 1. The Guide (R K Narayan, 3), 2. The White Tiger (Aravind Adiga, 2), 3. Train to Pakistan (Khushwant Singh, 2).
- Error Handling: try/catch wraps execution; upstream PostgREST errors return 502 JSON with status/detail; unexpected runtime errors return 500 JSON.
- Scaling Tradeoff: Fetching loan rows and aggregating in Deno/TS works for small datasets but transfers excess rows at 100k+ loans; at scale, aggregation should move into PostgreSQL via an RPC function (GROUP BY book_id ORDER BY count(*) DESC LIMIT 3).
- Verified Live Behavior: GET .../popular-books returns HTTP 200 with CORS * and the 3 JSON objects; POST returns HTTP 405 {"error":"Method not allowed. Use GET."}.

6. Part 4 — Standalone Frontend (index.html):
- Single self-contained HTML/CSS/JS file; opens directly via double-click (file://) with zero build steps, frameworks, or external CDN scripts.
- Fetches Three Most Popular Books via GET to /functions/v1/popular-books.
- Fetches Full Book Catalogue via GET to /rest/v1/books?select=title,author,isbn,published_year,copies_total&order=title.asc using apikey and Authorization: Bearer <anon_key> (also supports sb_publishable_... keys by omitting Authorization: Bearer).
- XSS Protection: Renders all values using document.createElement and .textContent instead of innerHTML.
- Live Data: Both sections query Supabase dynamically on page load; DB/loan updates reflect on refresh without redeploying HTML or Edge Function.`,
  },
];
