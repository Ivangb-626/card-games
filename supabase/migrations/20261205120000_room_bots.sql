-- Bots en las salas digitales.
-- Un bot es un miembro de la sala sin usuario: lo juega la Edge Function. Solo el anfitrión los añade o quita,
-- y solo antes de empezar la partida. Ocupan asiento y cuentan para el límite de jugadores del juego.

alter table public.room_members alter column auth_user_id drop not null;
alter table public.room_members add column if not exists is_bot boolean not null default false;
alter table public.room_members drop constraint if exists room_members_bot_user_check;
alter table public.room_members add constraint room_members_bot_user_check
  check ((is_bot and auth_user_id is null) or (not is_bot and auth_user_id is not null));

create or replace function public.room_payload(p_room_id uuid)
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select jsonb_build_object(
    'id', r.id,
    'code', r.code,
    'gameType', r.game_type,
    'hostMemberId', r.host_member_id,
    'status', r.status,
    'expiresAt', r.expires_at,
    'members', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', m.id,
            'identityId', m.identity_id,
            'name', m.display_name,
            'isHost', m.is_host,
            'isBot', m.is_bot,
            'connection', m.connection_status,
            'seat', m.seat
          )
          order by m.seat
        )
        from public.room_members m
        where m.room_id = r.id
      ),
      '[]'::jsonb
    )
  )
  from public.rooms r
  where r.id = p_room_id;
$$;

-- Primer asiento libre de la sala: al quitar un bot queda un hueco que puede ocupar quien entre después.
create or replace function private.free_room_seat(p_room_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select min(s.seat)
  from generate_series(0, 8) as s(seat)
  where not exists (
    select 1 from public.room_members m where m.room_id = p_room_id and m.seat = s.seat
  );
$$;

revoke all on function private.free_room_seat(uuid) from public, anon, authenticated;

create or replace function public.room_member_limit(p_game_type text)
returns integer
language sql
immutable
set search_path = public
as $$
  select case when p_game_type = 'poker' then 9 else 4 end;
$$;

revoke all on function public.room_member_limit(text) from public, anon, authenticated;

create or replace function public.add_room_bot(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
  v_number integer;
  v_seat integer;
begin
  if auth.uid() is null then
    raise exception 'guest_session_required';
  end if;
  select r.* into v_room from public.rooms r where r.id = p_room_id for update;
  if v_room.id is null or not exists (
    select 1 from public.room_members m where m.room_id = p_room_id and m.auth_user_id = auth.uid() and m.is_host
  ) then
    raise exception 'not_host';
  end if;
  if v_room.status <> 'waiting' or v_room.expires_at <= now() then
    raise exception 'game_started';
  end if;
  if (select count(*) from public.room_members where room_id = p_room_id) >= public.room_member_limit(v_room.game_type) then
    raise exception 'room_full';
  end if;

  select min(n) into v_number
  from generate_series(1, 9) as n
  where not exists (
    select 1 from public.room_members m where m.room_id = p_room_id and lower(m.display_name) = lower('Bot ' || n)
  );
  v_seat := private.free_room_seat(p_room_id);

  insert into public.room_members(room_id, auth_user_id, identity_id, display_name, seat, is_bot)
  values (p_room_id, null, 'bot:' || gen_random_uuid(), 'Bot ' || v_number, v_seat, true);

  insert into public.room_events(room_id, member_id, event_type, event_data, version)
  select p_room_id, m.id, 'bot_added', '{}'::jsonb, coalesce((select max(e.version) from public.room_events e where e.room_id = p_room_id), 0) + 1
  from public.room_members m
  where m.room_id = p_room_id and m.seat = v_seat;

  update public.rooms set updated_at = now() where id = p_room_id;
  return public.room_payload(p_room_id);
end;
$$;

create or replace function public.remove_room_bot(p_room_id uuid, p_member_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
begin
  if auth.uid() is null then
    raise exception 'guest_session_required';
  end if;
  select r.* into v_room from public.rooms r where r.id = p_room_id for update;
  if v_room.id is null or not exists (
    select 1 from public.room_members m where m.room_id = p_room_id and m.auth_user_id = auth.uid() and m.is_host
  ) then
    raise exception 'not_host';
  end if;
  if v_room.status <> 'waiting' then
    raise exception 'game_started';
  end if;
  delete from public.room_members where id = p_member_id and room_id = p_room_id and is_bot;
  if not found then
    raise exception 'room_not_found';
  end if;
  update public.rooms set updated_at = now() where id = p_room_id;
  return public.room_payload(p_room_id);
end;
$$;

revoke all on function public.add_room_bot(uuid) from public;
grant execute on function public.add_room_bot(uuid) to authenticated;
revoke all on function public.remove_room_bot(uuid, uuid) from public;
grant execute on function public.remove_room_bot(uuid, uuid) to authenticated;

-- Igual que la versión anterior, pero cada jugador nuevo ocupa el primer asiento libre.
create or replace function public.join_private_room(p_code text, p_identity_id text, p_display_name text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
  v_member public.room_members;
  v_seat integer;
begin
  if auth.uid() is null then
    raise exception 'guest_session_required';
  end if;
  if length(trim(p_display_name)) = 0 then
    raise exception 'name_empty';
  end if;

  select r.* into v_room
  from public.rooms r
  join public.room_invites i on i.room_id = r.id
  where r.code = upper(trim(p_code))
    and r.status in ('waiting', 'playing', 'finished')
    and (r.expires_at > now() or r.status <> 'waiting')
    and i.expires_at > now()
  limit 1;

  if v_room.id is null then
    raise exception 'room_not_found';
  end if;

  select m.* into v_member
  from public.room_members m
  where m.room_id = v_room.id
    and m.identity_id = p_identity_id;

  if v_member.id is not null then
    update public.room_members
    set display_name = case when v_room.status = 'waiting' then trim(p_display_name) else display_name end,
        connection_status = 'connected',
        auth_user_id = auth.uid()
    where id = v_member.id;
    return public.room_payload(v_room.id);
  end if;

  -- Chinchón: con la partida empezada solo se entra entre rondas; la Edge Function sienta al jugador nuevo.
  -- Póker: se entra en cualquier momento a mirar y se pide sitio, que el anfitrión aprueba entre manos.
  if v_room.status = 'finished'
    or (v_room.status = 'playing' and v_room.game_type = 'chinchon' and coalesce((
      select g.view ->> 'phase' from public.room_game_public g where g.room_id = v_room.id
    ), '') <> 'round-ended') then
    raise exception 'game_started';
  end if;

  if (select count(*) from public.room_members where room_id = v_room.id) >= public.room_member_limit(v_room.game_type) then
    raise exception 'room_full';
  end if;

  if exists (
    select 1
    from public.room_members
    where room_id = v_room.id
      and lower(display_name) = lower(trim(p_display_name))
  ) then
    raise exception 'name_duplicate';
  end if;

  v_seat := private.free_room_seat(v_room.id);
  insert into public.room_members(room_id, auth_user_id, identity_id, display_name, seat)
  values (v_room.id, auth.uid(), p_identity_id, trim(p_display_name), v_seat);

  insert into public.room_events(room_id, member_id, event_type, event_data, version)
  select v_room.id, m.id, 'player_joined', '{}'::jsonb,
         coalesce(max(e.version), 0) + 1
  from public.room_members m
  left join public.room_events e on e.room_id = v_room.id
  where m.room_id = v_room.id and m.identity_id = p_identity_id
  group by m.id;

  return public.room_payload(v_room.id);
end;
$$;

revoke all on function public.join_private_room(text, text, text) from public;
grant execute on function public.join_private_room(text, text, text) to anon, authenticated;
