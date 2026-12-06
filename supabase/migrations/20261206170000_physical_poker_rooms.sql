-- Póker en sala con cartas reales (sala física online): la sala lo recuerda desde que se crea en el modo físico,
-- así no depende de un interruptor en el móvil del anfitrión. El póker digital siempre reparte la máquina.

alter table public.rooms add column if not exists physical boolean not null default false;

-- La versión anterior tenía tres parámetros: se sustituye por la que admite `p_physical`.
drop function if exists public.create_private_room(text, text, text);

-- Igual que la versión de 20261206140000_ratscrew_rooms.sql, con `p_physical`.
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
  if p_game_type not in ('chinchon', 'poker', 'ratscrew') then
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

-- Igual que la versión de 20261206160000_profile_photos.sql, con `physical`.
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
    'physical', r.physical,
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
            'connection', public.room_member_connection(m.is_bot, m.last_seen_at),
            'seat', m.seat,
            'avatar', m.avatar,
            'color', m.color,
            'avatarUrl', m.avatar_url,
            'autoPlay', m.auto_play,
            'expelled', m.expelled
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

