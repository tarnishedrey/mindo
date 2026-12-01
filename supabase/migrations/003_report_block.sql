create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

alter table public.blocks enable row level security;

drop policy if exists "Students see who they blocked" on public.blocks;
create policy "Students see who they blocked"
  on public.blocks for select to authenticated
  using (blocker_id = auth.uid());

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  reported_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (reason in ('spam', 'pelecehan', 'tidak_pantas', 'palsu', 'lainnya')),
  details text not null default '' check (char_length(details) <= 500),
  created_at timestamptz not null default now(),
  check (reporter_id <> reported_id)
);

alter table public.reports enable row level security;

drop policy if exists "Students file reports as themselves" on public.reports;
create policy "Students file reports as themselves"
  on public.reports for insert to authenticated
  with check (reporter_id = auth.uid());

drop policy if exists "Students see their own reports" on public.reports;
create policy "Students see their own reports"
  on public.reports for select to authenticated
  using (reporter_id = auth.uid());

create or replace function public.is_blocked(a uuid, b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  )
$$;

alter table public.connections drop constraint if exists connections_status_check;
alter table public.connections add constraint connections_status_check
  check (status in ('pending', 'accepted', 'declined', 'blocked'));

drop policy if exists "Signed-in students can read profiles" on public.profiles;
create policy "Signed-in students can read profiles"
  on public.profiles for select to authenticated
  using (not public.is_blocked(auth.uid(), id));

drop policy if exists "Students send requests as themselves" on public.connections;
create policy "Students send requests as themselves"
  on public.connections for insert to authenticated
  with check (requester_id = auth.uid() and status = 'pending' and not public.is_blocked(requester_id, addressee_id));

create or replace function public.block_user(target uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or target is null or target = auth.uid() then
    raise exception 'Tidak bisa memblokir akun ini';
  end if;
  insert into blocks (blocker_id, blocked_id) values (auth.uid(), target) on conflict do nothing;
  update connections set status = 'blocked'
  where (requester_id = auth.uid() and addressee_id = target)
     or (requester_id = target and addressee_id = auth.uid());
end $$;

create or replace function public.unblock_user(target uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from blocks where blocker_id = auth.uid() and blocked_id = target;
  if not exists (select 1 from blocks where blocker_id = target and blocked_id = auth.uid()) then
    delete from connections
    where status = 'blocked'
      and ((requester_id = auth.uid() and addressee_id = target) or (requester_id = target and addressee_id = auth.uid()));
  end if;
end $$;

create or replace function public.my_blocks()
returns table (id uuid, full_name text, university text)
language sql stable security definer set search_path = public as $$
  select p.id, p.full_name, p.university
  from blocks b join profiles p on p.id = b.blocked_id
  where b.blocker_id = auth.uid()
  order by b.created_at desc
$$;

revoke all on function public.block_user(uuid), public.unblock_user(uuid), public.my_blocks(), public.is_blocked(uuid, uuid) from public, anon;
grant execute on function public.block_user(uuid), public.unblock_user(uuid), public.my_blocks(), public.is_blocked(uuid, uuid) to authenticated;
grant select on public.blocks to authenticated;
grant select, insert on public.reports to authenticated;
revoke all on public.blocks, public.reports from anon;
grant select, insert, update, delete on public.blocks, public.reports to service_role;
