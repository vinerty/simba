#!/bin/sh
set -eu

export POSTGRES_USER="${DB_USER:-postgres}"
export POSTGRES_PASSWORD="${DB_PASSWORD:?Задайте DB_PASSWORD в server/.env}"
export POSTGRES_DB="${DB_NAME:-tourregion}"

exec docker-entrypoint.sh postgres
