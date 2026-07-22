# Deploying to Cloud Run

The container is a static nginx image built from the Vite output. It listens on
`$PORT`, which Cloud Run injects at start-up (the image defaults it to `8080`),
so no port configuration is needed beyond the flag below.

## One-time project setup (an owner, not the deploy key)

Do this **once per project**, signed in as a human with Owner/Editor. It is
deliberately not in `deploy.sh` — see "Why setup is separate" below.

```bash
gcloud auth login
gcloud config set project bidlens-474804

# 1. Enable the APIs the deploy needs.
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com

# 2. Grant the deploy service account the least privilege that works.
SA=jjdate-deployer@bidlens-474804.iam.gserviceaccount.com
PROJECT=bidlens-474804
PROJECT_NUMBER=$(gcloud projects describe $PROJECT --format='value(projectNumber)')

for ROLE in \
  roles/run.admin \
  roles/cloudbuild.builds.editor \
  roles/artifactregistry.writer \
  roles/storage.admin
do
  gcloud projects add-iam-policy-binding $PROJECT \
    --member="serviceAccount:$SA" --role="$ROLE"
done

# 3. Let it deploy services that RUN AS the runtime service account.
gcloud iam service-accounts add-iam-policy-binding \
  "$PROJECT_NUMBER-compute@developer.gserviceaccount.com" \
  --member="serviceAccount:$SA" \
  --role="roles/iam.serviceAccountUser"
```

For this project all of that is **already done** — the same key deploys the
`jjdate` service today, and `gcloud run services list` succeeds with it.

### Why setup is separate

Enabling an API requires `roles/serviceusage.serviceUsageAdmin`, which is a
project-administration capability: it can turn on billable services. A key that
sits on a laptop and in CI should never carry it. Nor should it be able to
change IAM.

So the split is:

| | who | when | can it change project config? |
|---|---|---|---|
| setup | a human owner | once | yes — that's the point |
| `deploy.sh` | deploy service account | every push | **no** |

A deploy script that self-provisions is convenient exactly until you notice it
means your CI credential is a project admin. The correct failure mode is the one
you hit: the deploy stops with a clear "permission denied to enable service"
rather than silently escalating.

`gcloud run deploy --source .` needs nothing provisioned per-deploy — Cloud
Build stages into its own `cloud-run-source-deploy` Artifact Registry repo and
creates it on first use with the build account's own rights.

## Deploy

```bash
./deploy.sh
```

That is the whole thing, and it is **idempotent** — run it as often as you like:

| step | first run | every run after |
|---|---|---|
| image | built from the `Dockerfile` on Cloud Build | **rebuilt** |
| Cloud Run service | created | updated with a new revision |
| URL | assigned | unchanged |

Same service name + region + project means the same service and the same URL,
so re-running redeploys rather than accumulating services. The script reads the
project straight out of `key.json`, so it cannot deploy into whatever project
happened to be active, and prints the resulting URL and revision.

`--source .` uploads the repo (minus `.gcloudignore`) and builds on Cloud Build,
so no local Docker daemon and no manual image push are involved. Each build gets
its own image, so there is no risk of a "successful" deploy that quietly keeps
serving the previous one.

Overrides are environment variables:

```bash
REGION=asia-east1 ./deploy.sh
SERVICE=dc-economics-staging ./deploy.sh
KEY_FILE=/path/to/other-key.json ./deploy.sh
```

The first run will offer to create the Artifact Registry repository; accept it.

### The service-account key

`key.json` is a **live credential** — anyone holding it can act as that service
account in your project. It is listed in `.gitignore`, `.dockerignore`, and
`.gcloudignore`, so it cannot be committed, swept into a Docker build context,
or uploaded to Cloud Build. Keep it that way, and rotate it in the IAM console
if it is ever exposed.

The script activates it into a **throwaway `CLOUDSDK_CONFIG` directory that is
deleted on exit**, so running it does not disturb (or overwrite) your own
`gcloud auth login` session.

The service account needs `roles/run.admin`, `roles/cloudbuild.builds.editor`,
`roles/artifactregistry.writer`, and `roles/iam.serviceAccountUser`; the Cloud
Run, Cloud Build, and Artifact Registry APIs must be enabled on the project.

`--allow-unauthenticated` makes the service public. That is the intent here —
the page is a self-contained client-side model that collects nothing — but drop
the flag in `deploy.sh` if you want it behind IAM instead.

## Verify locally first

```bash
docker compose -f docker-compose.yml up -d --build web
curl -I http://localhost:8080
```

Expect `HTTP/1.1 200 OK` plus `x-content-type-options: nosniff`. This exercises
the same `${PORT}` template substitution Cloud Run relies on, so a 200 here
means the deployed container will bind correctly.

The explicit `-f docker-compose.yml` skips `docker-compose.override.yml`, which
Compose would otherwise merge in — the point of this check is to run exactly
what deploys.

## Local development

`docker-compose.override.yml` is applied automatically, so the plain commands
are the local ones:

```bash
docker compose up dev                     # Vite + HMR  → http://localhost:5173
docker compose up --build web             # nginx build → http://localhost:8080
docker compose run --rm test              # Vitest, once
```

## Notes

- **Sizing.** The site is static; `--min-instances 0` (the default) is fine and
  costs nothing at idle. Cold start is a few hundred milliseconds.
- **Caching.** `/assets/*` is fingerprinted by Vite and served `immutable` for a
  year; `index.html` is not cached, so a redeploy is picked up immediately.
- **Custom domain.** `gcloud run domain-mappings create --service dc-economics
  --domain <your-domain>`, then add the DNS records it prints.
