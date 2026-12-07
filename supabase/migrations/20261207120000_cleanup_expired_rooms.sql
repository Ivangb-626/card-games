-- Limpieza automática de salas (decisión del 2026-12-07). Cada hora se borran las salas que caducaron hace más de
-- 3 horas y en las que ninguna persona ha enviado un latido en ese tiempo. Al borrar la sala se borran en cascada
-- sus miembros, invitaciones, eventos, checkpoints, partida, vista común, manos y expulsados.

create extension if not exists pg_cron;

create or replace function private.cleanup_expired_rooms()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted integer;
begin
  delete from public.rooms r
  where r.expires_at < now() - interval '3 hours'
    and not exists (
      select 1 from public.room_members m
      where m.room_id = r.id and not m.is_bot and m.last_seen_at > now() - interval '3 hours'
    );
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function private.cleanup_expired_rooms() from public, anon, authenticated;

select cron.schedule('cleanup-expired-rooms', '0 * * * *', $$select private.cleanup_expired_rooms()$$);
