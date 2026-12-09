-- Amigos e invitaciones (Fase 27, decisión del 2026-12-09). Solo entre cuentas: cada perfil tiene un código de amigo
-- que se comparte a mano; no hay búsqueda ni perfiles públicos. Un amigo solo ve nombre, avatar y color, que ya se ven
-- en las salas. Todas las escrituras pasan por funciones; las tablas solo se pueden leer.

alter table public.profiles add column if not exists friend_code text;

create or replace function private.new_friend_code()
returns text language plpgsql security definer set search_path = '' as $$
declare v_code text; v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  loop
    v_code := '';
    for i in 1..8 loop v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::int, 1); end loop;
    exit when not exists (select 1 from public.profiles where friend_code = v_code);
  end loop;
  return v_code;
end;
$$;
revoke all on function private.new_friend_code() from public, anon, authenticated;

update public.profiles set friend_code = private.new_friend_code() where friend_code is null;
alter table public.profiles alter column friend_code set not null;
create unique index if not exists profiles_friend_code_key on public.profiles (friend_code);

create or replace function private.set_friend_code()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.friend_code is null then new.friend_code := private.new_friend_code(); end if;
  return new;
end;
$$;
revoke all on function private.set_friend_code() from public, anon, authenticated;
drop trigger if exists profiles_set_friend_code on public.profiles;
create trigger profiles_set_friend_code before insert on public.profiles for each row execute function private.set_friend_code();

-- El código de amigo nunca se cambia desde la aplicación.
create or replace function private.keep_friend_code()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.friend_code := old.friend_code;
  return new;
end;
$$;
revoke all on function private.keep_friend_code() from public, anon, authenticated;
drop trigger if exists profiles_keep_friend_code on public.profiles;
create trigger profiles_keep_friend_code before update on public.profiles for each row execute function private.keep_friend_code();

create table if not exists public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester uuid not null references auth.users(id) on delete cascade,
  addressee uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester <> addressee)
);
create unique index if not exists friendships_pair on public.friendships (least(requester, addressee), greatest(requester, addressee));
create index if not exists friendships_addressee on public.friendships (addressee);
alter table public.friendships enable row level security;
drop policy if exists friendships_select on public.friendships;
create policy friendships_select on public.friendships for select to authenticated using ((select auth.uid()) in (requester, addressee));
revoke all on public.friendships from anon, authenticated;
grant select on public.friendships to authenticated;

create table if not exists public.friend_invites (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references auth.users(id) on delete cascade,
  to_user uuid not null references auth.users(id) on delete cascade,
  room_code text not null,
  game_type text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 minutes'
);
create unique index if not exists friend_invites_unique on public.friend_invites (from_user, to_user, room_code);
create index if not exists friend_invites_to_user on public.friend_invites (to_user);
alter table public.friend_invites enable row level security;
drop policy if exists friend_invites_select on public.friend_invites;
create policy friend_invites_select on public.friend_invites for select to authenticated using ((select auth.uid()) in (from_user, to_user));
revoke all on public.friend_invites from anon, authenticated;
grant select on public.friend_invites to authenticated;

-- Solo las cuentas (no las sesiones de invitado) usan los amigos.
create or replace function private.require_account()
returns uuid language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then raise exception 'account_required'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid()) then raise exception 'account_required'; end if;
  return auth.uid();
end;
$$;
revoke all on function private.require_account() from public, anon, authenticated;

create or replace function public.my_friend_code()
returns text language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.require_account(); v_code text;
begin
  select friend_code into v_code from public.profiles where id = v_user;
  return v_code;
end;
$$;

create or replace function public.request_friend(p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.require_account(); v_other uuid; v_existing public.friendships;
begin
  select id into v_other from public.profiles where friend_code = upper(trim(p_code));
  if v_other is null then raise exception 'friend_code_unknown'; end if;
  if v_other = v_user then raise exception 'friend_self'; end if;
  select * into v_existing from public.friendships where least(requester, addressee) = least(v_user, v_other) and greatest(requester, addressee) = greatest(v_user, v_other);
  if v_existing.id is not null then
    if v_existing.status = 'accepted' then raise exception 'friend_exists'; end if;
    -- Si la otra persona ya había pedido ser amiga, se aceptan las dos peticiones a la vez.
    if v_existing.addressee = v_user then
      update public.friendships set status = 'accepted' where id = v_existing.id;
      return jsonb_build_object('status', 'accepted');
    end if;
    raise exception 'friend_pending';
  end if;
  insert into public.friendships(requester, addressee) values (v_user, v_other);
  return jsonb_build_object('status', 'pending');
end;
$$;

create or replace function public.respond_friend(p_id uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.require_account(); v_row public.friendships;
begin
  select * into v_row from public.friendships where id = p_id and addressee = v_user and status = 'pending';
  if v_row.id is null then raise exception 'friend_not_found'; end if;
  if p_accept then update public.friendships set status = 'accepted' where id = p_id; else delete from public.friendships where id = p_id; end if;
end;
$$;

create or replace function public.remove_friend(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.require_account();
begin
  delete from public.friendships where id = p_id and v_user in (requester, addressee);
  if not found then raise exception 'friend_not_found'; end if;
end;
$$;

create or replace function public.list_friends()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.require_account();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', f.id, 'status', f.status,
      'direction', case when f.requester = v_user then 'outgoing' else 'incoming' end,
      'userId', p.id, 'displayName', p.display_name, 'avatar', p.avatar, 'color', p.color, 'avatarUrl', p.avatar_url
    ) order by f.status, p.display_name)
    from public.friendships f
    join public.profiles p on p.id = case when f.requester = v_user then f.addressee else f.requester end
    where v_user in (f.requester, f.addressee)
  ), '[]'::jsonb);
end;
$$;

create or replace function public.invite_friend(p_friend uuid, p_room_code text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.require_account(); v_room public.rooms;
begin
  if not exists (select 1 from public.friendships where status = 'accepted' and least(requester, addressee) = least(v_user, p_friend) and greatest(requester, addressee) = greatest(v_user, p_friend)) then raise exception 'friend_not_found'; end if;
  select r.* into v_room from public.rooms r where r.code = upper(trim(p_room_code)) and r.status in ('waiting', 'playing')
    and exists (select 1 from public.room_members m where m.room_id = r.id and m.auth_user_id = v_user);
  if v_room.id is null then raise exception 'room_not_found'; end if;
  insert into public.friend_invites(from_user, to_user, room_code, game_type) values (v_user, p_friend, v_room.code, v_room.game_type)
  on conflict (from_user, to_user, room_code) do update set created_at = now(), expires_at = now() + interval '30 minutes';
end;
$$;

create or replace function public.my_friend_invites()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.require_account();
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', i.id, 'roomCode', i.room_code, 'gameType', i.game_type, 'fromName', p.display_name, 'fromAvatar', p.avatar, 'fromColor', p.color, 'createdAt', i.created_at) order by i.created_at desc)
    from public.friend_invites i
    join public.profiles p on p.id = i.from_user
    where i.to_user = v_user and i.expires_at > now()
      and exists (select 1 from public.rooms r where r.code = i.room_code and r.status in ('waiting', 'playing'))
  ), '[]'::jsonb);
end;
$$;

create or replace function public.dismiss_friend_invite(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.require_account();
begin
  delete from public.friend_invites where id = p_id and to_user = v_user;
end;
$$;

revoke all on function public.my_friend_code(), public.request_friend(text), public.respond_friend(uuid, boolean), public.remove_friend(uuid), public.list_friends(), public.invite_friend(uuid, text), public.my_friend_invites(), public.dismiss_friend_invite(uuid) from public, anon;
grant execute on function public.my_friend_code(), public.request_friend(text), public.respond_friend(uuid, boolean), public.remove_friend(uuid), public.list_friends(), public.invite_friend(uuid, text), public.my_friend_invites(), public.dismiss_friend_invite(uuid) to authenticated;

-- Las invitaciones caducadas se limpian junto con las salas.
create or replace function private.cleanup_friend_invites()
returns void language sql security definer set search_path = '' as $$
  delete from public.friend_invites where expires_at < now() - interval '1 day';
$$;
revoke all on function private.cleanup_friend_invites() from public, anon, authenticated;
