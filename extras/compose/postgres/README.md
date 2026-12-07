# PostgreSQL

Start Docker Desktop. From the repository root, create the local password
files and the self-signed certificate. The `.local` directory is ignored by Git.

```powershell
$local = 'extras/compose/postgres/.local'
New-Item -ItemType Directory -Force $local
foreach ($file in 'password.txt', 'student-password.txt', 'keycloak-password.txt') {
    $path = Join-Path (Resolve-Path $local).Path $file
    if (-not (Test-Path $path)) {
        [IO.File]::WriteAllText($path, [Security.Cryptography.RandomNumberGenerator]::GetHexString(48))
    }
}
if (-not (Test-Path "$local/server.key") -and -not (Test-Path "$local/server.crt")) {
    openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -sha256 -days 365 -noenc -subj '/CN=localhost' -addext 'subjectAltName=DNS:localhost,DNS:postgres,IP:127.0.0.1' -keyout "$local/server.key" -out "$local/server.crt"
}
```

If `openssl` is missing from PowerShell's PATH, use the OpenSSL executable
from Git for Windows as described in the project README. Keep the password
files together with the existing database volume.

```powershell
docker compose -f extras/compose/postgres/compose.yml up -d --wait
docker compose -f extras/compose/postgres/compose.yml exec -T postgres sh /init/init-student-db.sh
docker compose -f extras/compose/postgres/compose.yml exec -T postgres sh /init/init-keycloak-db.sh
```

The initialization creates the `student` database and user, creates the schema
and loads the three CSV files. An already initialized database keeps its data.
It also creates the empty `keycloak` database and user for the
[local Keycloak](../keycloak/README.md), which creates its tables itself.
Connect to `localhost:5432` with TLS, the database and username `student`, and
the password from `.local/student-password.txt`. Use `.local/server.crt` as
the trusted certificate.

The Compose project used to be called `hono-postgres`. If your database is
older than the new name, remove the old container once with
`docker compose -p hono-postgres down` and run the commands above again. The
old data stays in the volume `hono-postgres_pg_data` until you delete it.

For the Hono server, copy the root `.env.example` to `.env` and set
`DB_PASSWORD` to the password from `.local/student-password.txt`.
Set `DB_ADMIN_PASSWORD` to the password from `.local/password.txt`. The server
only uses it to reload the database in development and test, because loading
the CSV files with `copy-csv.sql` needs the `postgres` admin account.
The other connection settings are in the `[db]` section of `config.toml`.

After updating an existing database to the version with student deletion, run
the initialization command above again. It adds cascading deletion to the two
foreign keys without reloading existing students.
