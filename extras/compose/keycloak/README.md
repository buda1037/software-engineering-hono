# Keycloak

Keycloak is the login server. It runs over HTTPS and stores its data in the
local PostgreSQL database. When it starts, it imports the realm `hono` from
`realm/hono-realm.json`: the client `hono-client` with the roles `admin` and
`student`, and two test users.

First set up the [local PostgreSQL database](../postgres/README.md),
including the `keycloak` database. Then, from the repository root, create the
local passwords, the client secret and the self-signed certificate. The
`.local` directory is ignored by Git.

```powershell
$local = 'extras/compose/keycloak/.local'
New-Item -ItemType Directory -Force $local
foreach ($file in 'admin-password.txt', 'client-secret.txt', 'test-password.txt') {
    $path = Join-Path (Resolve-Path $local).Path $file
    if (-not (Test-Path $path)) {
        [IO.File]::WriteAllText($path, [Security.Cryptography.RandomNumberGenerator]::GetHexString(48))
    }
}
if (-not (Test-Path "$local/server.key") -and -not (Test-Path "$local/server.crt")) {
    openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -sha256 -days 365 -noenc -subj '/CN=localhost' -addext 'subjectAltName=DNS:localhost,DNS:keycloak,IP:127.0.0.1' -keyout "$local/server.key" -out "$local/server.crt"
}
```

Start Keycloak. Compose also starts PostgreSQL if it is not running yet. The
first start takes a minute or two.

```powershell
docker compose -f extras/compose/keycloak/compose.yml up -d --wait
```

| What          | Value                                                                                                                                               |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin console | <https://localhost:8843/admin>, user `tmp`, password from `.local/admin-password.txt`                                                               |
| Realm         | `hono`, configuration at <https://localhost:8843/realms/hono/.well-known/openid-configuration>                                                      |
| Client        | `hono-client`, secret from `.local/client-secret.txt`                                                                                               |
| Test users    | `admin` with the role `admin`, and `mamu1011` (Max Mustermann in the sample data) with the role `student`, password from `.local/test-password.txt` |

Use `.local/server.crt` as the trusted certificate, or accept the browser
warning for the self-signed certificate.

For the Hono server, set `CLIENT_SECRET` in the root `.env` to the secret from
`.local/client-secret.txt`. Every token names
`https://localhost:8843/realms/hono` as its issuer, also when the app in Docker
Compose reaches Keycloak at `keycloak:8443`. The tokens contain the roles in
`resource_access.hono-client.roles` and the audience `hono-client`.

The import only runs if the realm does not exist yet. After changing
`realm/hono-realm.json`, delete the realm `hono` in the admin console and run
`docker compose -f extras/compose/keycloak/compose.yml restart keycloak`.

On Linux, the container's user must be able to read the files in `.local`,
for example after `chmod a+r`.
