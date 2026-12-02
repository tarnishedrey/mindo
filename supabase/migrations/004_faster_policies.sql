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
