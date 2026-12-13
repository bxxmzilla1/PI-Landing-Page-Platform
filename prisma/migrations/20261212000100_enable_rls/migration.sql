-- Lock every table away from Supabase's public API roles.
-- RLS is on with no policies, so the anon/authenticated keys can read or write nothing.
-- The app connects as the table owner (postgres) through Prisma, which bypasses RLS.

ALTER TABLE "Lead" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ApiKey" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Settings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BlockedVisitor" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "RateLimit" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON "Lead", "ApiKey", "Settings", "BlockedVisitor", "RateLimit", "_prisma_migrations" FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON "Lead", "ApiKey", "Settings", "BlockedVisitor", "RateLimit", "_prisma_migrations" FROM authenticated;
  END IF;
END
$$;
