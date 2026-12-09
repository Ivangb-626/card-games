# Despliegue de Supabase para el Chinchón digital

Guía paso a paso para aplicar las migraciones y desplegar la Edge Function `chinchon-game` en el proyecto **card-games** (`pqvoolwxgffdmxbvpujs`). Los comandos están pensados para PowerShell en Windows y se ejecutan desde la raíz del repositorio.

> Son cambios sobre el proyecto real de Supabase. Revisa cada paso antes de ejecutarlo.
>
> Con la CLI 3.x, `migration list`, `migration repair` y `db push` trabajan por defecto contra una base local en Docker. Para usar el proyecto vinculado hay que añadir `--remote`, como en los comandos de esta guía. `functions deploy` ya usa el proyecto vinculado.

## Qué se despliega

| Pieza | Archivo | Para qué sirve |
|---|---|---|
| Borrador previo (ya aplicado) | `supabase/migrations/20261121223623_202611210001_create_private_rooms.sql` | Primer borrador de salas que se aplicó en Supabase; se conserva solo para que el historial coincida. |
| Esquema de salas | `supabase/migrations/20261123200000_replace_room_draft_schema.sql` | Borra el borrador y crea salas, jugadores, invitaciones, eventos y RLS tal como los usa la aplicación. |
| Migración de partida | `supabase/migrations/20261123200100_digital_chinchon_games.sql` | Estado privado de la partida, vista común, manos privadas, Realtime, `save_chinchon_game` y bloqueo de nuevas entradas cuando la partida ya ha empezado. |
| Salas de póker | `supabase/migrations/20261204120000_digital_poker_rooms.sql` | Tipo de juego en `rooms` (`chinchon` o `poker`), asientos de 0 a 8, límite de 4 o 9 jugadores según el juego y entrada en una sala de póker empezada para mirar y pedir sitio. |
| Cuentas y perfil | `supabase/migrations/20261206120000_account_profiles.sql` | Tabla `profiles` con RLS, avatar y color en `room_members` copiados del perfil y `room_payload` con esos datos. |
| Presencia | `supabase/migrations/20261206130000_room_presence.sql` | Latido, conexión calculada, jugar por el ausente, expulsar y bloqueo de expulsados. |
| Salas de Egyptian Ratscrew | `supabase/migrations/20261206140000_ratscrew_rooms.sql` | Tipo de juego `ratscrew`, hasta 6 jugadores y entrada solo antes de empezar. |
| Ajustes en la cuenta | `supabase/migrations/20261206150000_profile_settings.sql` | Columna `profiles.settings` con los ajustes sincronizados. |
| Fotos de perfil | `supabase/migrations/20261206160000_profile_photos.sql` | Bucket `avatars` con políticas por carpeta, `avatar_url` en perfiles y salas. |
| Salas de Brisca | `supabase/migrations/20261208120000_brisca_rooms.sql` | Tipo de juego `brisca`, hasta 4 jugadores (con 4, por parejas) y entrada solo antes de empezar. |
| Edge Function | `supabase/functions/brisca-game/` | Árbitro de la Brisca: valida cada jugada, guarda las manos privadas y juega por los bots. |
| Salas de Escoba | `supabase/migrations/20261209120000_escoba_rooms.sql` | Tipo de juego `escoba`, hasta 4 jugadores (con 4, por parejas) y entrada solo antes de empezar. |
| Salas de Tute | `supabase/migrations/20261209130000_tute_rooms.sql` | Tipo de juego `tute`, hasta 4 jugadores (con 4, por parejas) y entrada solo antes de empezar. |
| Salas de Cinquillo | `supabase/migrations/20261209140000_cinquillo_rooms.sql` | Tipo de juego `cinquillo`, hasta 6 jugadores y entrada solo antes de empezar. |
| Salas de Siete y medio | `supabase/migrations/20261209150000_sieteymedio_rooms.sql` | Tipo de juego `sieteymedio`, hasta 6 jugadores contra la banca y entrada solo antes de empezar. |
| Edge Function | `supabase/functions/sieteymedio-game/` | Árbitro del Siete y medio: reparte, juega la banca y los bots y guarda las manos privadas. |
| Edge Function | `supabase/functions/cinquillo-game/` | Árbitro del Cinquillo: valida cada carta y cada pase, guarda las manos privadas y juega por los bots. |
| Edge Function | `supabase/functions/tute-game/` | Árbitro del Tute: valida jugadas y cantes, guarda las manos privadas y juega por los bots. |
| Edge Function | `supabase/functions/escoba-game/` | Árbitro de la Escoba: valida cada jugada y lo que se lleva, guarda las manos privadas y juega por los bots. |
| Edge Function | `supabase/functions/ratscrew-game/` | Árbitro del Egyptian Ratscrew: aplica jugadas y golpes en orden de llegada y juega por los bots. |
| Edge Function | `supabase/functions/chinchon-game/` | Árbitro del Chinchón: valida cada jugada con el motor compartido y guarda el resultado. Rechaza las salas de póker. |
| Edge Function | `supabase/functions/poker-game/` | Árbitro del póker digital: reparte, valida cada jugada, mide el plazo para deshacer y guarda con `save_chinchon_game`, que es genérica. |
| Motor compartido | `supabase/functions/_shared/` | Copia de los archivos de `src/domain` que lista `scripts/sync-edge-shared.mjs`, más `roomGameServer.ts`, el árbitro común de las ocho funciones, que solo existe aquí. |

## Paso 1 · Comprobar el acceso anónimo

Los invitados entran con una sesión anónima de Supabase.

1. Abre el panel de Supabase → proyecto **card-games** → **Authentication** → **Sign In / Providers**.
2. Comprueba que **Allow anonymous sign-ins** está activado. Si no lo está, actívalo y guarda.

## Paso 1b · Configurar las cuentas

Las cuentas usan email y contraseña con confirmación. En el panel de Supabase → proyecto **card-games** → **Authentication**:

1. **Sign In / Providers** → **Email**: activado, con **Confirm email** activado. Conviene subir la longitud mínima de la contraseña a 8, la misma que pide la aplicación.
2. **URL Configuration**: **Site URL** `https://card-games-umber.vercel.app`. En **Redirect URLs** añade `https://card-games-umber.vercel.app/cuenta`, `http://localhost:5173/cuenta` y, si se usa GitHub Pages, `https://ivangb-626.github.io/card-games/cuenta`.
3. **Emails** → plantilla **Change email address** (crear cuenta convierte al invitado cambiando su email): añade el código para poder confirmar sin salir de la pestaña, por ejemplo `<p>Tu código: <strong>{{ .Token }}</strong></p>`, y deja el enlace `{{ .ConfirmationURL }}`.
4. El SMTP incluido en Supabase solo envía unos pocos correos por hora y es para pruebas. Para uso real, configura un SMTP propio en **Authentication** → **Emails** → **SMTP Settings**.

## Paso 1c · Iniciar sesión con Google (cuando se quiera activar)

1. En Google Cloud Console, crea un cliente OAuth de tipo «Aplicación web» con la URI de redirección `https://pqvoolwxgffdmxbvpujs.supabase.co/auth/v1/callback`.
2. En Supabase → **Authentication** → **Sign In / Providers** → **Google**, actívalo con el Client ID y el Client Secret.
3. En Vercel, añade la variable `VITE_GOOGLE_AUTH=on` y vuelve a desplegar: aparece el botón «Continuar con Google» en la pantalla de cuenta.

## Paso 2 · Sincronizar el motor compartido

Cada vez que cambie el dominio hay que copiarlo a la Edge Function:

```powershell
npm run sync:edge
npm test
```

`npm test` falla si las copias de `supabase/functions/_shared` no coinciden con `src/domain`.

## Paso 3 · Iniciar sesión en la CLI de Supabase

No hace falta instalar nada; `npx` descarga la CLI la primera vez.

```powershell
npx supabase --version
npx supabase login
```

`login` abre el navegador para autorizar la CLI con tu cuenta de Supabase.

## Paso 4 · Vincular el repositorio con el proyecto

La primera vez hay que crear `supabase/config.toml` y vincularlo:

```powershell
npx supabase init
npx supabase link --project-ref pqvoolwxgffdmxbvpujs
```

- `init` crea `supabase/config.toml`. Si pregunta por la configuración de VS Code o de Deno, puedes responder que no.
- `link` pide la contraseña de la base de datos del proyecto (Project Settings → Database). Si no la recuerdas, puedes restablecerla desde ahí.
- Conviene añadir `supabase/config.toml` al repositorio. La carpeta `supabase/.temp` que crea la CLI no debe subirse.

## Paso 5 · Revisar qué migraciones tiene ya el proyecto

```powershell
npx supabase migration list --remote
```

La salida tiene una columna **Local** y otra **Remote**. El estado esperado antes de desplegar es:

| Local | Remote |
|---|---|
| `20261121223623` | `20261121223623` |
| `20261123200000` | (vacío) |
| `20261123200100` | (vacío) |

Si aparece alguna versión solo en Remote que no está en el repositorio, no sigas: descárgala con `npx supabase migration fetch --remote`, responde **No** si pregunta si quieres sobrescribir y revísala antes de aplicar nada.

## Paso 6 · Aplicar las migraciones pendientes

Primero, una simulación que no cambia nada:

```powershell
npx supabase db push --dry-run --remote
```

Debe listar exactamente `20261123200000_replace_room_draft_schema.sql` y `20261123200100_digital_chinchon_games.sql`. La primera **borra las tablas del borrador** (y cualquier sala que contengan) antes de crear las definitivas. Si es así, aplícalas:

```powershell
npx supabase db push --remote
```

## Paso 7 · Desplegar la Edge Function

```powershell
npx supabase functions deploy chinchon-game --use-api
npx supabase functions deploy poker-game --use-api
npx supabase functions deploy ratscrew-game --use-api
npx supabase functions deploy brisca-game --use-api
npx supabase functions deploy escoba-game --use-api
npx supabase functions deploy tute-game --use-api
npx supabase functions deploy cinquillo-game --use-api
npx supabase functions deploy sieteymedio-game --use-api
```

- La función usa la verificación JWT por defecto: solo responde a usuarios con sesión, que en esta aplicación son los invitados anónimos.
- No hace falta configurar secretos: `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` los inyecta Supabase automáticamente.
- Si el despliegue pide Docker, añade `--use-api` para que el empaquetado se haga en los servidores de Supabase.

Comprueba en el panel → **Edge Functions** que aparece `chinchon-game`.

## Paso 8 · Comprobar Realtime

La migración de partida añade `rooms`, `room_members`, `room_game_public` y `room_game_hands` a la publicación `supabase_realtime`. En el panel → **Database** → **Publications** → `supabase_realtime`, deberían aparecer esas cuatro tablas.

## Paso 9 · Configurar la web publicada

Los workflows de GitHub Pages y de Vercel compilan la aplicación en GitHub Actions y leen la clave pública de Supabase de las **variables del repositorio**. La URL del proyecto va fija en `src/infrastructure/supabase/config.ts`. Sin la clave, la web muestra «Falta la configuración pública de Supabase» y no deja crear salas.

1. En GitHub: repositorio → **Settings** → **Secrets and variables** → **Actions** → pestaña **Variables** → **New repository variable**.
2. Crea `VITE_SUPABASE_ANON_KEY` con la clave **anon** o **publishable** (Supabase → Project Settings → API). Nunca la `service_role` ni una clave `sb_secret_…`.
3. En **Actions**, vuelve a ejecutar los workflows **Deploy Card Games to Vercel** y **Deploy Card Games to GitHub Pages** (botón **Re-run all jobs**) o sube un commit nuevo a `main`.

Esta clave es pública por diseño: acaban dentro del JavaScript que descarga el navegador y la seguridad la ponen las políticas RLS y la Edge Function.

## Paso 10 · Probar en local

1. Crea `.env.local` en la raíz (no se sube al repositorio) con la clave pública del proyecto (Project Settings → API):

   ```
   VITE_SUPABASE_ANON_KEY=<clave anon o publishable>
   ```

2. Arranca la aplicación con `npm run dev`.
3. Abre `http://localhost:5173` en dos navegadores distintos (o uno normal y otro en ventana privada), porque cada jugador necesita su propia identidad local.
4. En el primero: **Modo digital → Chinchón**, escribe un nombre y pulsa **Crear sala**.
5. En el segundo: escribe otro nombre, introduce el código de la sala y pulsa **Entrar**.
6. En el primero, como anfitrión, pulsa **Empezar partida**.

Si algo falla, el panel → **Edge Functions** → `chinchon-game` → **Logs** muestra los errores de la función.

## Cuando cambie algo

| Cambio | Qué hacer |
|---|---|
| Reglas en `src/domain` (Chinchón o póker) | `npm run sync:edge`, `npm test` y repetir el paso 7. |
| `supabase/functions/chinchon-game/index.ts` | Repetir el paso 7. |
| Nueva migración en `supabase/migrations/` | Repetir los pasos 5 y 6. |
