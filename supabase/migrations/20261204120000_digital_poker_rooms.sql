-- Salas de póker digital.
-- Cada sala indica su juego. El póker admite hasta 9 jugadores (asientos 0 a 8) y deja entrar en la sala con la
-- partida empezada: se mira como espectador y se pide sitio, que el anfitrión aprueba entre manos.
-- La partida se guarda con save_chinchon_game, que ya es genérica (estado, vista común y manos privadas).

alter table public.rooms
  add column if not exists game_type text not null default 'chinchon'
  check (game_type in ('chinchon', 'poker'));

alter table public.room_members drop constraint if exists room_members_seat_check;
alter table public.room_members add constraint room_members_seat_check check (seat between 0 and 8);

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

-- Sustituye a create_private_room(text, text): el juego es opcional y por defecto es Chinchón, así que las
-- llamadas anteriores siguen funcionando.
drop function if exists public.create_private_room(text, text);

create or replace function public.create_private_room(p_identity_id text, p_display_name text, p_game_type text default 'chinchon')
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
  if p_game_type not in ('chinchon', 'poker') then
    raise exception 'invalid_game_type';
  end if;

  loop
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    begin
      insert into public.rooms(code, expires_at, game_type)
      values (v_code, now() + interval '30 minutes', p_game_type)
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
  values (v_room.id, v_member.id, 'room_created', jsonb_build_object('gameType', p_game_type), 1);

  return public.room_payload(v_room.id);
end;
$$;

revoke all on function public.create_private_room(text, text, text) from public;
grant execute on function public.create_private_room(text, text, text) to anon, authenticated;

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
  v_limit integer;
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

  v_limit := case when v_room.game_type = 'poker' then 9 else 4 end;
  select count(*) into v_seat
  from public.room_members
  where room_id = v_room.id;
  if v_seat >= v_limit then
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
