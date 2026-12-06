-- Foto de perfil (paso 3 de cuentas): se sube a Storage (bucket público `avatars`, una carpeta por cuenta) y se
-- copia al miembro de la sala igual que el avatar y el color, para que los demás la vean en la mesa.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 524288, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Cada cuenta (no las sesiones de invitado) solo escribe en su carpeta: avatars/<id de usuario>/...
drop policy if exists avatars_own_insert on storage.objects;
create policy avatars_own_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false) = false
  );

drop policy if exists avatars_own_update on storage.objects;
create policy avatars_own_update on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists avatars_own_delete on storage.objects;
create policy avatars_own_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- La subida con upsert necesita poder leer su propio archivo.
drop policy if exists avatars_own_select on storage.objects;
create policy avatars_own_select on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

alter table public.profiles add column if not exists avatar_url text check (avatar_url is null or length(avatar_url) < 500);
alter table public.room_members add column if not exists avatar_url text;

create or replace function private.copy_profile_to_room_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select p.avatar, p.color, p.avatar_url into new.avatar, new.color, new.avatar_url
  from public.profiles p
  where p.id = new.auth_user_id;
  if not found then
    new.avatar := null;
    new.color := null;
    new.avatar_url := null;
  end if;
  return new;
end;
$$;

create or replace function private.sync_profile_to_room_members()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at := now();
  update public.room_members m
  set avatar = new.avatar, color = new.color, avatar_url = new.avatar_url
  from public.rooms r
  where m.room_id = r.id
    and m.auth_user_id = new.id
    and r.status in ('waiting', 'playing');
  return new;
end;
$$;

-- Igual que la versión de 20261206130000_room_presence.sql, con la foto de perfil.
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

