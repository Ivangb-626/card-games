-- Ajustes de la aplicación guardados en la cuenta (paso 2 de cuentas): idioma, animaciones, tema, tapete y reverso.
-- Se guardan como JSON con la fecha del último cambio; la aplicación se queda con la copia más reciente.

alter table public.profiles add column if not exists settings jsonb not null default '{}'::jsonb;
alter table public.profiles drop constraint if exists profiles_settings_size;
alter table public.profiles add constraint profiles_settings_size check (pg_column_size(settings) < 4096);
