-- Restore the already committed authenticated-only project table access intent.
-- No data, authenticated grants, RLS policy, helper, provider or other table changes.
revoke all on table adigunlightdesign.projects from public, anon;
