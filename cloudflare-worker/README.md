# instApped Build Bridge

The Worker source in `worker.js` is intended for the Cloudflare Worker at `api.castelmei.com`.

## Required Worker variables/secrets

Text variables:

- `GITHUB_OWNER=castelnoleal`
- `GITHUB_REPO=instApped`
- `GITHUB_WORKFLOW=build-app.yml`

Secrets:

- `GITHUB_TOKEN` = a new fine-grained GitHub token scoped to `castelnoleal/instApped`.
- `CASTEL_SIGNING_ACCESS_TOKEN` = a strong random secret shared only with the Factory UI operator; required for release signing.
- `OPENAI_API_KEY` = optional OpenAI API key used by the server-side AI build supervisor.

Required GitHub token permissions:

- **Actions: Read and write** — required to dispatch `build-app.yml`.
- **Contents: Read and write** — required to create `build-inputs/<build-id>/manifest.json`, `status.json`, and source chunks.

The OpenAI key and both required secrets are server-side only. Never put any credential in `factory/index.html` or any public repository file.

## AI build supervisor

When `OPENAI_API_KEY` is present, the Worker calls an OpenAI model using function calling before it queues a build. The model receives only normalized build metadata and must call the strict `approve_build` tool. Deterministic validation remains authoritative, and the Worker performs the actual GitHub write and workflow dispatch.

## Endpoints

- `GET /health` — verifies the bridge is online and configured.
- `POST /build` — validates a build request, optionally runs the AI supervisor, stores the build manifest/source in GitHub, and dispatches `build-app.yml`.
- `GET /build/<build-id>` — returns the build status written by GitHub Actions.

## Current upload limit

HTML and ZIP sources can be up to 20 MB on Free and 150 MB on Pro, Business and passes. Up to 8 MB travels inside the build request. Anything larger is sent first in 4 MB parts through `POST /upload/start` and `POST /upload/part` (see `uploads.js`), stored as Git blobs, joined to the build branch, and taken off the branch by `scripts/drop-source.sh` once the build machine has it. Website builds upload nothing.

## First production test

Use:

`https://example.com/`

with a unique package such as:

`com.example.myapp`

Deployment trigger verification: Account ID updated.
