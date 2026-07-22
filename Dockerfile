# --- Stage 1: build the static site --------------------------------------
FROM node:20-alpine AS build
WORKDIR /app

# Install deps against the lockfile for reproducible builds.
COPY package.json package-lock.json* ./
RUN npm ci

# Build (tsc typecheck + vite build -> /app/dist).
COPY . .
RUN npm run build

# --- Stage 2: serve with nginx -------------------------------------------
FROM nginx:1.27-alpine AS serve

# Cloud Run injects $PORT and the container must listen on it. The nginx image
# entrypoint runs envsubst over /etc/nginx/templates/*.template on startup, so
# the listen directive is resolved at run time rather than baked in.
ENV PORT=8080
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
