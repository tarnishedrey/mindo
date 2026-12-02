create or replace function public.is_campus_email(email text)
returns boolean language sql immutable as $$
  select lower(email) like '%.ac.id' or lower(email) like '%@demo.mindo.test'
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 80),
  university text not null default '',
  city text not null default '',
  faculty text not null default '',
  study_program text not null default '',
  year smallint not null default 1 check (year between 1 and 8),
  bio text not null default '' check (char_length(bio) <= 280),
  courses text[] not null default '{}',
  availability text[] not null default '{}',
  quiz_answers smallint[] check (quiz_answers is null or array_length(quiz_answers, 1) in (8, 10)),
  mood text check (mood in ('fokus', 'diskusi', 'produktif', 'santai', 'bantu')),
  mood_date date,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Signed-in students can read profiles"
  on public.profiles for select to authenticated using (true);

create policy "Students create their own profile with a campus email"
  on public.profiles for insert to authenticated
  with check (id = auth.uid() and public.is_campus_email(auth.jwt() ->> 'email'));

create policy "Students update their own profile"
  on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create table public.connections (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade,
  addressee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);

create unique index connections_pair_idx
  on public.connections (least(requester_id, addressee_id), greatest(requester_id, addressee_id));

alter table public.connections enable row level security;

create policy "Students see their own connections"
  on public.connections for select to authenticated
  using (auth.uid() in (requester_id, addressee_id));

create policy "Students send requests as themselves"
  on public.connections for insert to authenticated
  with check (requester_id = auth.uid() and status = 'pending');

create policy "Only the receiver answers a request"
  on public.connections for update to authenticated
  using (addressee_id = auth.uid())
  with check (addressee_id = auth.uid() and status in ('accepted', 'declined'));

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.connections (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null default '' check (char_length(body) <= 2000),
  kind text not null default 'text' check (kind in ('text', 'session', 'agree', 'checkin')),
  session jsonb,
  meta jsonb,
  created_at timestamptz not null default now()
);

create index messages_connection_idx on public.messages (connection_id, created_at);
create index messages_kind_idx on public.messages (kind, connection_id);

alter table public.messages enable row level security;

create or replace function public.is_accepted_member(conn uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.connections c
    where c.id = conn and c.status = 'accepted' and auth.uid() in (c.requester_id, c.addressee_id)
  )
$$;

create policy "Connected students read their chat"
  on public.messages for select to authenticated
  using (public.is_accepted_member(connection_id));

create policy "Connected students write to their chat"
  on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_accepted_member(connection_id));

alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.connections;

create or replace function public.sample_auto_accept()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  sample_name text;
begin
  if auth.role() = 'service_role' then
    return new;
  end if;
  select split_part(full_name, ' ', 1) into sample_name
  from profiles where id = new.addressee_id and is_sample;
  if sample_name is null then
    return new;
  end if;
  update connections set status = 'accepted' where id = new.id;
  insert into messages (connection_id, sender_id, body)
  values (new.id, new.addressee_id,
          'Hai! ' || sample_name || ' di sini. Makasih udah ngajak, ayo belajar bareng!');
  return new;
end $$;

create trigger connections_sample_auto_accept
  after insert on public.connections
  for each row execute function public.sample_auto_accept();

create or replace function public.sample_auto_reply()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  other uuid;
  replies text[] := array[
    'Boleh banget! Kamu biasanya paling enak belajar jam berapa?',
    'Siap, aku juga lagi butuh teman buat bahas materi ini 😄',
    'Oke, nanti aku bawa rangkuman bab kemarin ya.',
    'Sip, kabari aja kalau mau mulai.'
  ];
  n int;
  pact jsonb;
begin
  if auth.role() = 'service_role' or new.kind = 'agree' then
    return new;
  end if;

  select case when c.requester_id = new.sender_id then c.addressee_id else c.requester_id end
    into other
  from connections c where c.id = new.connection_id;

  if not exists (select 1 from profiles where id = other and is_sample)
     or exists (select 1 from profiles where id = new.sender_id and is_sample) then
    return new;
  end if;

  if new.kind = 'session' then
    insert into messages (connection_id, sender_id, body, kind, meta)
    values (new.connection_id, other, 'Setuju dengan Study Pact', 'agree', jsonb_build_object('ref', new.id));
    insert into messages (connection_id, sender_id, body)
    values (new.connection_id, other, 'Jadwalnya cocok, aku ikut! Pact-nya juga oke 👍');
    return new;
  end if;

  if new.kind = 'checkin' then
    select m.session -> 'pact' into pact
    from messages m where m.id = nullif(new.meta ->> 'ref', '')::uuid;
    insert into messages (connection_id, sender_id, body, kind, meta)
    values (new.connection_id, other, 'Check-in', 'checkin', jsonb_build_object(
      'day', new.meta ->> 'day',
      'ref', new.meta -> 'ref',
      'comfort', 4,
      'followed', coalesce((new.meta ->> 'followed')::boolean, true),
      'helpful', case when jsonb_typeof(pact) = 'array' and jsonb_array_length(pact) > 0
                      then jsonb_build_array(pact -> 0 ->> 'id') else '[]'::jsonb end
    ));
    insert into messages (connection_id, sender_id, body)
    values (new.connection_id, other, 'Aku juga sudah check-in. Streak kita aman! 🔥');
    return new;
  end if;

  select count(*) into n from messages where connection_id = new.connection_id and kind = 'text';
  insert into messages (connection_id, sender_id, body)
  values (new.connection_id, other, replies[(n % 4) + 1]);
  return new;
end $$;

create trigger messages_sample_auto_reply
  after insert on public.messages
  for each row execute function public.sample_auto_reply();

grant usage on schema public to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.connections to authenticated;
grant select, insert on public.messages to authenticated;
grant execute on function public.is_campus_email(text) to authenticated;
grant execute on function public.is_accepted_member(uuid) to authenticated;
revoke all on public.profiles, public.connections, public.messages from anon;
grant usage on schema public to service_role;
grant select, insert, update, delete on public.profiles, public.connections, public.messages to service_role;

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

create index if not exists connections_requester_idx on public.connections (requester_id);
create index if not exists connections_addressee_idx on public.connections (addressee_id);
create index if not exists blocks_blocked_idx on public.blocks (blocked_id);
create index if not exists reports_reported_idx on public.reports (reported_id);

create or replace function public.blocked_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select blocked_id from public.blocks where blocker_id = auth.uid()
  union
  select blocker_id from public.blocks where blocked_id = auth.uid()
$$;

create or replace function public.my_chat_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select id from public.connections
  where status = 'accepted' and auth.uid() in (requester_id, addressee_id)
$$;

revoke all on function public.blocked_ids(), public.my_chat_ids() from public, anon;
grant execute on function public.blocked_ids(), public.my_chat_ids() to authenticated;

drop policy if exists "Signed-in students can read profiles" on public.profiles;
create policy "Signed-in students can read profiles"
  on public.profiles for select to authenticated
  using (not (id = any (array(select public.blocked_ids()))));

drop policy if exists "Students create their own profile with a campus email" on public.profiles;
create policy "Students create their own profile with a campus email"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()) and public.is_campus_email((select auth.jwt()) ->> 'email'));

drop policy if exists "Students update their own profile" on public.profiles;
create policy "Students update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "Students see their own connections" on public.connections;
create policy "Students see their own connections"
  on public.connections for select to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));

drop policy if exists "Students send requests as themselves" on public.connections;
create policy "Students send requests as themselves"
  on public.connections for insert to authenticated
  with check (requester_id = (select auth.uid()) and status = 'pending' and not public.is_blocked(requester_id, addressee_id));

drop policy if exists "Only the receiver answers a request" on public.connections;
create policy "Only the receiver answers a request"
  on public.connections for update to authenticated
  using (addressee_id = (select auth.uid()))
  with check (addressee_id = (select auth.uid()) and status in ('accepted', 'declined'));

drop policy if exists "Connected students read their chat" on public.messages;
create policy "Connected students read their chat"
  on public.messages for select to authenticated
  using (connection_id = any (array(select public.my_chat_ids())));

drop policy if exists "Connected students write to their chat" on public.messages;
create policy "Connected students write to their chat"
  on public.messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and connection_id = any (array(select public.my_chat_ids())));

drop policy if exists "Students see who they blocked" on public.blocks;
create policy "Students see who they blocked"
  on public.blocks for select to authenticated
  using (blocker_id = (select auth.uid()));

drop policy if exists "Students file reports as themselves" on public.reports;
create policy "Students file reports as themselves"
  on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()));

drop policy if exists "Students see their own reports" on public.reports;
create policy "Students see their own reports"
  on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()));
