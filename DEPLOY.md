# Deploying to Cloud Run

The container is a static nginx image built from the Vite output. It listens on
`$PORT`, which Cloud Run injects at start-up (the image defaults it to `8080`),
so no port configuration is needed beyond the flag below.

## Deploy

```bash
gcloud run deploy dc-economics \
  --source . \
  --region asia-southeast1 \
  --allow-unauthenticated \
  --port 8080
```

`--source .` builds with Cloud Build using the repo `Dockerfile` — no local
Docker or image push required. The first run will offer to create the Artifact
Registry repository; accept it.

Assumes `gcloud` is authenticated (`gcloud auth login`) with a project set
(`gcloud config set project <PROJECT_ID>`) and the Cloud Run, Cloud Build, and
Artifact Registry APIs enabled.

`--allow-unauthenticated` makes the service public. That is the intent here —
the page is a self-contained client-side model that collects nothing — but drop
the flag if you want it behind IAM instead.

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
