# Despliegue en Vercel

Guía rápida para comprobar qué versión está publicada y desplegar la última. No contiene secretos: el token de Vercel solo vive en los secretos de GitHub y en la sesión local de la CLI.

## Dónde está el proyecto

| Dato | Valor |
|---|---|
| Cuenta de Vercel | `ivangb-626` (ámbito personal `ivangb-626s-projects`) |
| Proyecto | `card-games` |
| Producción | https://card-games-umber.vercel.app |
| Repositorio | https://github.com/Ivangb-626/card-games |
| Rama de producción | `main` |

El proyecto no está en el equipo BeraunFantasy: el conector de Vercel de claude.ai no lo ve si solo tiene autorizado ese equipo. Para consultarlo se usa la CLI de Vercel.

Hay un segundo proyecto, `card-games-ewao`, conectado al mismo repositorio. Parece un duplicado: cada push a `main` despliega en los dos.

## Cómo se despliega

Cada push a `main` despliega producción de dos formas a la vez:

1. **GitHub Actions** (`.github/workflows/deploy-vercel.yml`): comprueba tipos, construye y publica con `vercel deploy --prebuilt --prod`. Usa el entorno protegido `vercel-production` y los secretos `VERCEL_TOKEN`, `VERCEL_ORG_ID` y `VERCEL_PROJECT_ID`.
2. **Integración Git de Vercel**: el proyecto está conectado al repositorio y también construye cada push.

Las pull requests generan previews.

## Comprobar qué versión está publicada

1. Último commit de `main` en GitHub:

   ```sh
   git fetch origin
   git log origin/main --oneline -1
   ```

2. Último despliegue del workflow (el repositorio es público, no hace falta `gh`):

   ```sh
   curl -s "https://api.github.com/repos/Ivangb-626/card-games/actions/workflows/deploy-vercel.yml/runs?per_page=1" | grep -E '"(head_sha|status|conclusion)"'
   ```

   La versión está publicada si `head_sha` coincide con `origin/main` y `conclusion` es `success`.

3. Despliegues en Vercel:

   ```sh
   npx --yes vercel@latest ls card-games --scope ivangb-626s-projects
   ```

   Si la CLI pide sesión, iniciarla con `npx vercel login` (en Claude Code, `! npx vercel login`).

Si hay commits locales sin subir (`git log origin/main..HEAD`), esa versión todavía no está desplegada.

## Desplegar la última versión

Antes, pasar los tests y el build:

```sh
npm test
npm run build
```

Después, subir los cambios a `main`; el despliegue empieza solo:

```sh
git push origin main
```

Si se trabaja en otra rama, primero llevarla a `main` (merge o pull request) y subir `main`.

Solo en caso de emergencia, sin pasar por GitHub: `npx vercel@latest deploy --prod`. Deja producción con código que no está en `main`, así que el siguiente push lo sustituye.

## Enlazar la carpeta local

La carpeta ya se enlazó con `npx vercel link --project card-games --scope ivangb-626s-projects`. Eso crea `.vercel/project.json` (ignorado por Git) con el `projectId` y el `orgId`, y añade un `VERCEL_OIDC_TOKEN` temporal a `.env.local`.

## Monitorización de errores (Sentry)

Decisión del 2026-12-09 (Fase 27): Sentry solo se activa si existe `VITE_SENTRY_DSN`; sin ella, la aplicación funciona igual y no manda nada. No se activan Session Replay ni el widget de comentarios.

**Estado: configurado y activo.** Comprobado el 2026-12-10 con la CLI de Vercel y `gh secret list`:

| Variable | Tipo | Dónde está configurada | Para qué |
|---|---|---|---|
| `VITE_SENTRY_DSN` | Variable de entorno de Vercel (no secreta: va en el bundle) | Vercel → proyecto `card-games` (`ivangb-626s-projects`) → *Environment Variables*, `Production` | Activa `Sentry.init` en `src/instrument.ts`. `vercel pull`/`vercel build` la recoge sola; no hace falta tocarla en el workflow. |
| `SENTRY_AUTH_TOKEN` | Secreto de GitHub (creado el 2026-12-09) | *Settings* → *Secrets and variables* → *Actions*, o por entorno en `vercel-production` | Con ella, `vite.config.ts` crea la versión en Sentry (`VITE_RELEASE`, el commit) y sube los source maps ocultos. |
| `SENTRY_ORG` / `SENTRY_PROJECT` | Fijas en `deploy-vercel.yml` (`upvehu-tc` / `naipza-frontend`) | — | Identifican el proyecto de Sentry al subir los source maps. |

El conector de Vercel de claude.ai no ve este proyecto (está en la cuenta personal `ivangb-626s-projects`, no en el equipo autorizado `BeraunFantasy`); para comprobar o cambiar estas variables desde aquí hace falta la CLI de Vercel (`npx vercel env ls`), ya logueada localmente como `ivangb-626`.

## Dónde sacar cada dato

| Dato | Dónde |
|---|---|
| Token de Vercel (secreto) | https://vercel.com/account/settings/tokens → *Create Token*. Solo como secreto `VERCEL_TOKEN` en GitHub. |
| `VERCEL_PROJECT_ID` | Vercel → proyecto `card-games` → *Settings* → *General* → *Project ID*, o `.vercel/project.json`. |
| `VERCEL_ORG_ID` | Vercel → ámbito `ivangb-626s-projects` → *Settings* → *General* → *Team ID*, o `.vercel/project.json`. |
| Secretos de GitHub | https://github.com/Ivangb-626/card-games/settings/secrets/actions, o por entorno en *Settings* → *Environments* → `vercel-production`. |
| DSN de Sentry (si hay que rotarlo) | sentry.io → proyecto `naipza-frontend` (org `upvehu-tc`) → *Settings* → *Client Keys (DSN)*; se pone en Vercel con `npx vercel env add VITE_SENTRY_DSN production` o desde el dashboard. |
