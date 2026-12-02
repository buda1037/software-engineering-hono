#!/bin/sh
set -eu

mkdir -p /tmp/postgres-tls
install -m 600 /run/secrets/postgres_tls_key /tmp/postgres-tls/server.key
install -m 644 /run/secrets/postgres_tls_certificate /tmp/postgres-tls/server.crt

exec /usr/local/bin/docker-entrypoint.sh \
    -c ssl=on \
    -c ssl_cert_file=/tmp/postgres-tls/server.crt \
    -c ssl_key_file=/tmp/postgres-tls/server.key \
    -c hba_file=/init/pg_hba.conf
