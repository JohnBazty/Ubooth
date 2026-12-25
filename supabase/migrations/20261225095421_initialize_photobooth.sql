create table public.photobooth_sessions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    layout_key text not null check (length(trim(layout_key)) > 0),
    editor_state jsonb not null default '{}'::jsonb check (jsonb_typeof(editor_state) = 'object'),
    created_at timestamptz not null default now()
);

create index photobooth_sessions_user_history_idx
    on public.photobooth_sessions (user_id, created_at desc);

alter table public.photobooth_sessions enable row level security;
revoke all on table public.photobooth_sessions from public, anon, authenticated;
grant select, insert, update, delete on table public.photobooth_sessions to authenticated;
grant select, insert, update, delete on table public.photobooth_sessions to service_role;

create policy "Users manage their own photobooth sessions"
    on public.photobooth_sessions
    for all to authenticated
    using (user_id = (select auth.uid()))
    with check (user_id = (select auth.uid()));

insert into storage.buckets (id, name, public, allowed_mime_types)
values ('photobooth-photos', 'photobooth-photos', false, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Users manage photobooth photos in their own folder"
    on storage.objects
    for all to authenticated
    using (
        bucket_id = 'photobooth-photos'
        and (storage.foldername(name))[1] = (select auth.uid()::text)
    )
    with check (
        bucket_id = 'photobooth-photos'
        and (storage.foldername(name))[1] = (select auth.uid()::text)
    );
