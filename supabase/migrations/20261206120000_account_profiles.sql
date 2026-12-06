-- Cuentas de usuario (paso 1): perfil con nombre visible, avatar predefinido y color de jugador.
-- Solo las cuentas con email confirmado tienen perfil; los invitados anónimos siguen jugando sin él.
-- El avatar y el color se copian al miembro de la sala para que los vean los demás jugadores.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (length(trim(display_name)) between 1 and 24),
  avatar text not null default 'spade'
    check (avatar in ('spade', 'heart', 'diamond', 'club', 'joker', 'crown', 'star', 'moon', 'fox', 'owl', 'cat', 'frog')),
  color text not null default 'yellow'
    check (color in ('yellow', 'coral', 'lilac', 'mint', 'sky', 'rose', 'orange', 'lime')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Cada cuenta ve y edita solo su perfil. Las sesiones anónimas no tienen perfil.
create policy profiles_own_select on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy profiles_own_insert on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid()) and coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false) = false);

create policy profiles_own_update on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()) and coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false) = false);

grant select, insert, update on public.profiles to authenticated;
grant select on public.profiles to service_role;

-- Avatar y color del jugador en la sala. Vacíos para invitados y bots.
alter table public.room_members add column if not exists avatar text;
alter table public.room_members add column if not exists color text;

-- Al entrar en una sala (o volver a ella con otra sesión) el miembro toma el avatar y el color del perfil.
create or replace function private.copy_profile_to_room_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select p.avatar, p.color into new.avatar, new.color
  from public.profiles p
  where p.id = new.auth_user_id;
  if not found then
    new.avatar := null;
    new.color := null;
  end if;
  return new;
end;
$$;

revoke all on function private.copy_profile_to_room_member() from public, anon, authenticated;

drop trigger if exists room_members_copy_profile on public.room_members;
create trigger room_members_copy_profile
  before insert or update of auth_user_id on public.room_members
  for each row execute function private.copy_profile_to_room_member();

-- Si el jugador cambia su perfil, lo ven al momento en las salas que siguen abiertas.
create or replace function private.sync_profile_to_room_members()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at := now();
  update public.room_members m
  set avatar = new.avatar, color = new.color
  from public.rooms r
  where m.room_id = r.id
    and m.auth_user_id = new.id
    and r.status in ('waiting', 'playing');
  return new;
end;
$$;

revoke all on function private.sync_profile_to_room_members() from public, anon, authenticated;

drop trigger if exists profiles_sync_room_members on public.profiles;
create trigger profiles_sync_room_members
  before insert or update on public.profiles
  for each row execute function private.sync_profile_to_room_members();

-- Igual que la versión de 20261205120000_room_bots.sql, con el avatar y el color de cada miembro.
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
            'seat', m.seat,
            'avatar', m.avatar,
            'color', m.color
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
