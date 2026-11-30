alter table public.profiles
  add column if not exists mood text check (mood in ('fokus', 'diskusi', 'produktif', 'santai', 'bantu')),
  add column if not exists mood_date date;

alter table public.profiles drop constraint if exists profiles_quiz_answers_check;
alter table public.profiles add constraint profiles_quiz_answers_check
  check (quiz_answers is null or array_length(quiz_answers, 1) in (8, 10));

alter table public.messages add column if not exists meta jsonb;
alter table public.messages drop constraint if exists messages_kind_check;
alter table public.messages add constraint messages_kind_check
  check (kind in ('text', 'session', 'agree', 'checkin'));

create index if not exists messages_kind_idx on public.messages (kind, connection_id);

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

grant usage on schema public to service_role;
grant select, insert, update, delete on public.profiles, public.connections, public.messages to service_role;
