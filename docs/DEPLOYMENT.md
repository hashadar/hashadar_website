# Branching, CI and deployment

## Branching

| Branch | Role |
|--------|------|
| `main` | Production. Amplify autobuilds and deploys it. Default GitHub branch. |
| `develop` | Integration. Test here, then promote. No Amplify branch. |
| `feature/*`, `fix/*`, `chore/*`, `docs/*` | Day-to-day work, branched from `develop`. |
| `hotfix/*` | Urgent prod fix, branched from `main`. |

- Feature PRs target `develop`; CI `quality` must pass. Claude may merge them.
- Release: one PR `develop` → `main`, merged by HD. Prefer merge commits.
- Hotfix: PR to `main`, never to `develop` first. The sync workflow carries it onto `develop`.
- Do not enable "Delete head branches on merge": a `develop` → `main` PR would delete `develop`. Delete feature branches by hand.
- `main` should require a PR and the `quality` check. `develop` should block deletion and force-push. Actions needs **Read and write** workflow permissions so `sync-develop` can push.

### Sync `main` → `develop`

`.github/workflows/sync-develop.yml` runs on every push to `main`. If the trees match it resets `develop` to `main`; if `develop` has extra commits it rebases them; on a rebase conflict it opens an issue titled "Sync develop from main failed". After a sync, locally: `git fetch origin && git checkout develop && git reset --hard origin/develop`.

## CI (GitHub Actions)

`.github/workflows/ci.yml`: `npm ci`, production `npm audit` (high and above), lint, typecheck, tests. It runs on every pull request (no `paths-ignore`, because `quality` is a required check and a skipped run would block merge) and on pushes to `main`, where it also runs `next build`. It never deploys and needs no AWS credentials or `amplify_outputs.json`. Without that file, public blog and portfolio lists are empty in CI; Vitest covers markdown processing with fixtures.

## Deployment (AWS Amplify)

Amplify autobuild of `main` runs `amplify.yml`; this is the only deploy path. Keep autobuild on `main` only so Dependabot and feature branches do not burn build minutes.

### Backend

Backend definitions are in `amplify/` (Cognito, Job OS data/storage, Site Content storage, functions). `scripts/amplify-backend-changed.ts` compares the commit to its parent. A backend deploy (`npx ampx pipeline-deploy`) runs only if `amplify/` changed, or `package.json` / `package-lock.json` changed for Amplify-related deps (`@aws-amplify/*`, `aws-amplify`, `aws-cdk*`, `constructs`, `@aws-sdk/*`). Otherwise Amplify runs `npx ampx generate outputs` so the frontend still gets `amplify_outputs.json`. `amplify.yml.test.ts` locks this in.

| Environment | Outputs file |
|-------------|--------------|
| CI / marketing-only local | Absent (gitignored); public pages render with empty lists |
| Local sandbox | `npm run sandbox` writes it |
| Amplify, backend changed | `pipeline-deploy` generates it |
| Amplify, frontend only | `ampx generate outputs` |

### Function dependencies

Amplify bundles functions with esbuild from the **root** `node_modules`, installed from the root `package-lock.json`. Nothing runs `npm install` in `amplify/functions/*`, so function imports (`@aws-sdk/client-bedrock-runtime`, `@aws-sdk/client-s3`) must be root dependencies. Do not add per-function lockfiles.

### Node

`.nvmrc` (`22`) drives local and CI. `package.json` requires `>=22`. `amplify.yml` runs `nvm use 22` before `ampx`, install and build, and caches `.npm`, `node_modules` and `.next/cache`. Use the Amazon Linux 2023 build image and the Standard instance.

### Environment variables

WMW needs `WMW_SPREADSHEET_ID` and `WMW_GOOGLE_SA_SECRET_NAME` (default `wmw.google-service-account`, matching `[a-zA-Z0-9_.-]+`) as Amplify env vars, plus the Google service account as a shared Hosting secret read from SSM via the SSR Compute IAM role. Local Refresh uses `WMW_GOOGLE_SERVICE_ACCOUNT_JSON` or `_FILE`. The build writes non-secret fields into `wmw-ssr-config.ts`. Placeholders are in `.env.example`; details in [wmw/snapshot-storage.md](./wmw/snapshot-storage.md). Obsolete `SSH_PRIVATE_KEY` / `BLOG_REPO_*` variables can be removed from the console.

## Dependencies

Dependabot (`.github/dependabot.yml`) opens weekly npm PRs and quarterly Actions PRs against `develop`. Photos use Next.js image optimisation with a direct `sharp` dependency; do not set `images.unoptimized`. `package.json` `overrides` pin `katex` and `gray-matter`'s `js-yaml`. `npm ls` shows OpenTelemetry peer warnings inside Amplify's nested packages; that is an upstream issue and harmless.

See also [site/CONTEXT.md](./site/CONTEXT.md) and [adr/0003-site-content-and-admin.md](./adr/0003-site-content-and-admin.md) for Site Content.
