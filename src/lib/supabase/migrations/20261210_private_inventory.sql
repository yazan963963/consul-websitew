begin;

-- No browser role needs raw catalogs: all reads use the service-role server
-- client, with permission checks for administration and public projections.
drop policy if exists "Public read catalogs" on public.catalogs;
revoke select on table public.catalogs from anon, authenticated;

commit;
