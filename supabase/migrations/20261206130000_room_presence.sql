-- Presencia en las salas digitales, pausa por ausencia y herramientas del anfitrión.
-- Cada jugador envía un latido cada 10 s (room_heartbeat). Sin latido durante 15 s está «reconectando» y a los 30 s
-- «ausente»: la partida queda en pausa hasta que vuelva o el anfitrión juegue por él (auto_play) o lo expulse.
-- Las Edge Functions aplican la pausa con private.room_absent_members.

alter table public.room_members add column if not exists last_seen_at timestamptz not null default now();
alter table public.room_members add column if not exists auto_play boolean not null default false;
alter table public.room_members add column if not exists expelled boolean not null default false;

-- Quien es expulsado antes de empezar deja su asiento libre y no puede volver a entrar en esa sala.
create table if not exists public.room_expelled (
  room_id uuid not null references public.rooms(id) on delete cascade,
  identity_id text not null,
  created_at timestamptz not null default now(),
  primary key (room_id, identity_id)
);

alter table public.room_expelled enable row level security;
grant select on public.room_expelled to service_role;

create or replace function public.room_member_connection(p_is_bot boolean, p_last_seen timestamptz)
returns text
language sql
stable
set search_path = public
as $$
  select case
    when p_is_bot then 'connected'
    when p_last_seen > now() - interval '15 seconds' then 'connected'
    when p_last_seen > now() - interval '30 seconds' then 'reconnecting'
    else 'absent'
  end;
$$;

grant execute on function public.room_member_connection(boolean, timestamptz) to anon, authenticated, service_role;

-- Igual que la versión de 20261206120000_account_profiles.sql, con la conexión calculada por el latido.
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
            'connection', public.room_member_connection(m.is_bot, m.last_seen_at),
            'seat', m.seat,
            'avatar', m.avatar,
            'color', m.color,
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

-- Latido del jugador: sigue conectado. Al volver, deja de jugar por él el anfitrión.
create or replace function public.room_heartbeat(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'guest_session_required';
  end if;
  update public.room_members
  set last_seen_at = now(),
      connection_status = 'connected',
      auto_play = false
  where room_id = p_room_id
    and auth_user_id = auth.uid()
    and not is_bot
    and not expelled;
end;
$$;

revoke all on function public.room_heartbeat(uuid) from public;
grant execute on function public.room_heartbeat(uuid) to authenticated;

create or replace function private.require_room_host(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.room_members m where m.room_id = p_room_id and m.auth_user_id = auth.uid() and m.is_host
  ) then
    raise exception 'not_host';
  end if;
end;
$$;

revoke all on function private.require_room_host(uuid) from public, anon, authenticated;

-- El anfitrión juega por un ausente (lo hace el bot del juego, sin ver nada más) o deja de hacerlo.
create or replace function public.set_room_member_auto_play(p_room_id uuid, p_member_id uuid, p_on boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  perform private.require_room_host(p_room_id);
  update public.room_members
  set auto_play = p_on
  where id = p_member_id and room_id = p_room_id and not is_bot and not is_host and not expelled;
  if not found then
    raise exception 'room_not_found';
  end if;
  update public.rooms set updated_at = now() where id = p_room_id;
  return public.room_payload(p_room_id);
end;
$$;

revoke all on function public.set_room_member_auto_play(uuid, uuid, boolean) from public;
grant execute on function public.set_room_member_auto_play(uuid, uuid, boolean) to authenticated;

-- Antes de empezar: el anfitrión expulsa a un jugador. Su asiento queda libre y no puede volver a entrar.
create or replace function public.expel_room_member(p_room_id uuid, p_member_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member public.room_members;
begin
  perform private.require_room_host(p_room_id);
  if (select status from public.rooms where id = p_room_id) <> 'waiting' then
    raise exception 'game_started';
  end if;
  select * into v_member from public.room_members
  where id = p_member_id and room_id = p_room_id and not is_bot and not is_host;
  if v_member.id is null then
    raise exception 'room_not_found';
  end if;
  insert into public.room_expelled(room_id, identity_id) values (p_room_id, v_member.identity_id)
  on conflict do nothing;
  delete from public.room_members where id = v_member.id;

  insert into public.room_events(room_id, member_id, event_type, event_data, version)
  select p_room_id, null, 'player_expelled', jsonb_build_object('name', v_member.display_name),
         coalesce((select max(e.version) from public.room_events e where e.room_id = p_room_id), 0) + 1;

  update public.rooms set updated_at = now() where id = p_room_id;
  return public.room_payload(p_room_id);
end;
$$;

revoke all on function public.expel_room_member(uuid, uuid) from public;
grant execute on function public.expel_room_member(uuid, uuid) to authenticated;

-- Igual que la versión de 20261205120000_room_bots.sql, pero rechaza a los expulsados y registra el latido al volver.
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
