#!/bin/sh
set -eu

export PGPASSWORD="$(cat /run/secrets/postgres_password)"
export KEYCLOAK_PASSWORD="$(cat /run/secrets/keycloak_password)"
test -n "$KEYCLOAK_PASSWORD"

psql --username=postgres --dbname=postgres --set=ON_ERROR_STOP=1 --file=/init/keycloak/sql/create-db.sql
unset KEYCLOAK_PASSWORD

# Keycloak creates its tables itself when it starts.
psql --username=postgres --dbname=keycloak --set=ON_ERROR_STOP=1 \
    --command='CREATE SCHEMA IF NOT EXISTS keycloak AUTHORIZATION keycloak'
