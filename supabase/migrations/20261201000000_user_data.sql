-- Study data saved to each signed-in person's account: history, decks, summaries, writing and tutor chats.
-- One row per item. Each person can only read and change their own rows.
create table if not exists public.user_data (
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('history', 'decks', 'summaries', 'writing', 'chats')),
  item_id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, item_id)
);

alter table public.user_data enable row level security;

create policy "read own study data" on public.user_data
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own study data" on public.user_data
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "change own study data" on public.user_data
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own study data" on public.user_data
  for delete to authenticated using ((select auth.uid()) = user_id);
