-- Event management and guest replies: admins only.
--
-- * events: everyone can read them (the invite page is public); only admins
--   can add, change or delete them.
-- * rsvps: guests reply through the website (/api/rsvp, server side); only
--   admins can read, change or delete replies.
-- * events-picture bucket: only admins can upload or delete pictures. The
--   pictures themselves stay public, as the invite page shows them.
--
-- Safe to run more than once. No rows are changed.

begin;

-- Start from a clean slate, whatever the existing policies are called
do $$
declare
  p record;
begin
  for p in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public' and tablename in ('rsvps', 'events')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end;
$$;

alter table public.rsvps enable row level security;
alter table public.events enable row level security;

-- Guest replies
revoke all on public.rsvps from public, anon, authenticated;
grant select, update, delete on public.rsvps to authenticated;

create policy "Admins read RSVPs" on public.rsvps
  for select to authenticated
  using ((select public.is_admin()));

create policy "Admins update RSVPs" on public.rsvps
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins delete RSVPs" on public.rsvps
  for delete to authenticated
  using ((select public.is_admin()));

-- Events
revoke all on public.events from public, anon, authenticated;
grant select on public.events to anon, authenticated;
grant insert, update, delete on public.events to authenticated;

create policy "Everyone reads events" on public.events
  for select to anon, authenticated
  using (true);

create policy "Admins add events" on public.events
  for insert to authenticated
  with check ((select public.is_admin()));

create policy "Admins update events" on public.events
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins delete events" on public.events
  for delete to authenticated
  using ((select public.is_admin()));

-- Event pictures
drop policy if exists "Authenticated users can upload event images" on storage.objects;
drop policy if exists "Authenticated users can delete event images" on storage.objects;
drop policy if exists "Admins upload event images" on storage.objects;
drop policy if exists "Admins read event images" on storage.objects;
drop policy if exists "Admins delete event images" on storage.objects;

create policy "Admins upload event images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'events-picture' and (select public.is_admin()));

-- Deleting through the storage API first looks the file up
create policy "Admins read event images" on storage.objects
  for select to authenticated
  using (bucket_id = 'events-picture' and (select public.is_admin()));

create policy "Admins delete event images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'events-picture' and (select public.is_admin()));

commit;
