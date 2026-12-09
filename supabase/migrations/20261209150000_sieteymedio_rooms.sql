-- Salas de Siete y medio (Fase 18, decisión del 2026-12-09): octavo juego en salas con código, de 1 a 6 jugadores
-- contra la banca, que lleva la máquina, con bots. Solo se entra antes de empezar. Admite hasta 6 miembros. La partida
-- y las manos privadas se guardan con save_chinchon_game, que es genérica.
alter table public.rooms drop constraint if exists rooms_game_type_check;
alter table public.rooms add constraint rooms_game_type_check check (game_type in ('chinchon', 'poker', 'ratscrew', 'brisca', 'escoba', 'tute', 'cinquillo', 'sieteymedio'));

-- Igual que la versión de 20261209140000_cinquillo_rooms.sql, con 6 plazas también para el Siete y medio.
create or replace function public.room_member_limit(p_game_type text)
returns integer
language sql
immutable
set search_path = public
as $$
  select case p_game_type when 'poker' then 9 when 'ratscrew' then 6 when 'cinquillo' then 6 when 'sieteymedio' then 6 else 4 end;
$$;

revoke all on function public.room_member_limit(text) from public, anon, authenticated;

-- Igual que la versión de 20261209140000_cinquillo_rooms.sql, admitiendo el Siete y medio.
create or replace function public.create_private_room(p_identity_id text, p_display_name text, p_game_type text default 'chinchon', p_physical boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms;
  v_member public.room_members;
  v_code text;
begin
  if auth.uid() is null then
    raise exception 'guest_session_required';
  end if;
  if length(trim(p_display_name)) = 0 then
    raise exception 'name_empty';
  end if;
  if p_game_type not in ('chinchon', 'poker', 'ratscrew', 'brisca', 'escoba', 'tute', 'cinquillo', 'sieteymedio') then
    raise exception 'invalid_game_type';
  end if;

  loop
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    begin
      insert into public.rooms(code, expires_at, game_type, physical)
      values (v_code, now() + interval '30 minutes', p_game_type, p_game_type = 'poker' and p_physical)
      returning * into v_room;
      exit;
    exception when unique_violation then
    end;
  end loop;

  insert into public.room_members(room_id, auth_user_id, identity_id, display_name, seat, is_host)
  values (v_room.id, auth.uid(), p_identity_id, trim(p_display_name), 0, true)
  returning * into v_member;

  update public.rooms
  set host_member_id = v_member.id,
      updated_at = now()
  where id = v_room.id;

  insert into public.room_invites(room_id, code, expires_at)
  values (v_room.id, v_room.code, now() + interval '24 hours');

  insert into public.room_events(room_id, member_id, event_type, event_data, version)
  values (v_room.id, v_member.id, 'room_created', jsonb_build_object('gameType', p_game_type, 'physical', p_game_type = 'poker' and p_physical), 1);

  return public.room_payload(v_room.id);
end;
$$;

revoke all on function public.create_private_room(text, text, text, boolean) from public;
grant execute on function public.create_private_room(text, text, text, boolean) to anon, authenticated;

-- Igual que la versión de 20261209140000_cinquillo_rooms.sql: en el Siete y medio tampoco se entra con la partida empezada.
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

  if exists (select 1 from public.room_expelled x where x.room_id = v_room.id and x.identity_id = p_identity_id) then
    raise exception 'expelled';
  end if;

  select m.* into v_member
  from public.room_members m
  where m.room_id = v_room.id
    and m.identity_id = p_identity_id;

  if v_member.id is not null then
    update public.room_members
    set display_name = case when v_room.status = 'waiting' then trim(p_display_name) else display_name end,
        connection_status = 'connected',
        last_seen_at = case when expelled then last_seen_at else now() end,
        auto_play = false,
        auth_user_id = auth.uid()
    where id = v_member.id;
    return public.room_payload(v_room.id);
  end if;

  -- Chinchón: con la partida empezada solo se entra entre rondas; la Edge Function sienta al jugador nuevo.
  -- Póker: se entra en cualquier momento a mirar y se pide sitio, que el anfitrión aprueba entre manos.
  -- Egyptian Ratscrew, Brisca, Escoba, Tute, Cinquillo y Siete y medio: solo antes de empezar.
  if v_room.status = 'finished'
    or (v_room.status = 'playing' and v_room.game_type in ('ratscrew', 'brisca', 'escoba', 'tute', 'cinquillo', 'sieteymedio'))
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
