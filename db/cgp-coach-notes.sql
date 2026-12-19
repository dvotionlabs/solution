-- Additive per-client notes; no changes to existing records, roles or app installation.
create table public.cgp_coach_notes (
 id uuid primary key default gen_random_uuid(),
 client_id uuid not null references public.cgp_profiles(id),
 body text not null check (char_length(btrim(body)) between 1 and 2000),
 active boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.cgp_coach_notes enable row level security;
revoke all on public.cgp_coach_notes from public, anon, authenticated;
grant select,insert,update on public.cgp_coach_notes to authenticated;
create index cgp_coach_notes_client_order on public.cgp_coach_notes(client_id,active,created_at desc,id);
create policy cgp_notes_read on public.cgp_coach_notes for select to authenticated
 using ((select cgp_private.portal_admin()) or (active and client_id=(select cgp_private.portal_id())));
create policy cgp_notes_insert on public.cgp_coach_notes for insert to authenticated
 with check ((select cgp_private.portal_admin()) and exists(select 1 from public.cgp_profiles p where p.id=client_id and p.role='athlete' and p.active));
create policy cgp_notes_update on public.cgp_coach_notes for update to authenticated
 using ((select cgp_private.portal_admin()))
 with check ((select cgp_private.portal_admin()) and exists(select 1 from public.cgp_profiles p where p.id=client_id and p.role='athlete'));

