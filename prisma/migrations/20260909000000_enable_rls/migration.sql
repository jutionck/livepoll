-- Enable row level security on all public tables.
--
-- The app reaches the database only through Prisma on the `postgres` role,
-- which owns these tables and therefore is not affected by RLS. Nothing uses
-- PostgREST (no supabase-js client), so no policies are defined: with RLS on
-- and zero policies, the `anon` and `authenticated` roles are denied every row.

ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "questions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "votes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "testimonials" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "joined_participants" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "host_accounts" ENABLE ROW LEVEL SECURITY;

-- Defense in depth: drop the table grants PostgREST's roles inherit by
-- default, so the API surface stays closed even if a policy is added later.
-- Guarded because these roles only exist on Supabase, not on local Postgres.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON TABLE
      "sessions", "questions", "votes",
      "testimonials", "joined_participants", "host_accounts"
    FROM anon;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON TABLE
      "sessions", "questions", "votes",
      "testimonials", "joined_participants", "host_accounts"
    FROM authenticated;
  END IF;
END
$$;
