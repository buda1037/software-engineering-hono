#!/bin/sh
set -eu

# Keycloak reads these values only from environment variables.
KC_DB_PASSWORD="$(cat /run/secrets/keycloak_password)"
KC_BOOTSTRAP_ADMIN_PASSWORD="$(cat /run/secrets/keycloak_admin_password)"
# Placeholders in the realm file
CLIENT_SECRET="$(cat /run/secrets/keycloak_client_secret)"
TEST_PASSWORD="$(cat /run/secrets/keycloak_test_password)"
export KC_DB_PASSWORD KC_BOOTSTRAP_ADMIN_PASSWORD CLIENT_SECRET TEST_PASSWORD

exec /opt/keycloak/bin/kc.sh "$@"
