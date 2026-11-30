# ---- Front-end packages
FROM node:22-slim AS assets

WORKDIR /app
COPY package.json package-lock.json ./
COPY scripts/copy-vendor.mjs scripts/
RUN npm ci

# ---- Application ----
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PROJECT_ENVIRONMENT="/venv" \
    PATH="/venv/bin:$PATH"

RUN apt-get update && apt-get install -y \
    build-essential libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /app

COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

ENV PATH="/venv/bin:$PATH"

COPY . .

COPY --from=assets /app/static/vendor ./static/vendor

# Railway passes the port in $PORT. Elsewhere (docker-compose.prod.yml) it is 8000.
CMD ["sh", "-c", "exec gunicorn server.wsgi:application --bind 0.0.0.0:${PORT:-8000} --workers 3"]
