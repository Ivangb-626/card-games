-- Variantes de reglas en la sala (Fase 7, decisión del 2026-12-07): el anfitrión las elige en la sala de espera y los
-- demás las ven en directo (la tabla `rooms` ya está en la publicación de Realtime). La Edge Function del juego las
-- vuelve a validar al empezar; aquí solo se guarda un objeto pequeño.

alter table public.rooms add column if not exists variants jsonb not null default '{}'::jsonb;
alter table public.rooms drop constraint if exists rooms_variants_size;
alter table public.rooms add constraint rooms_variants_size check (jsonb_typeof(variants) = 'object' and pg_column_size(variants) < 2048);

-- Igual que la versión de 20261206170000_physical_poker_rooms.sql, con las variantes.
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
    'variants', r.variants,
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

-- El anfitrión cambia las variantes mientras la sala espera. Con la partida empezada quedan fijas.
create or replace function public.set_room_variants(p_room_id uuid, p_variants jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  perform private.require_room_host(p_room_id);
  if p_variants is null or jsonb_typeof(p_variants) <> 'object' or pg_column_size(p_variants) >= 2048 then
    raise exception 'invalid_variants';
  end if;
  update public.rooms
  set variants = p_variants, updated_at = now()
  where id = p_room_id and status = 'waiting';
  if not found then
    raise exception 'game_started';
  end if;
  return public.room_payload(p_room_id);
end;
$$;

revoke all on function public.set_room_variants(uuid, jsonb) from public;
grant execute on function public.set_room_variants(uuid, jsonb) to authenticated;
