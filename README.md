# Software Engineering with Hono

A Hono and TypeScript API for the Software Engineering project. The current
server reads students from PostgreSQL at `GET /rest`.

## Prerequisites

- Git and VS Code with the recommended workspace extensions
- Node.js 26.13.0 or a newer release in the 26.x series
- pnpm 12.26.0, as specified in `package.json`
- OpenSSL 3 for generating a local development certificate

## Set up the project

```sh
git clone https://github.com/buda1037/software-engineering-hono.git
cd software-engineering-hono
node --version
pnpm --version
pnpm install --frozen-lockfile
```

Open the repository folder in VS Code. The Extensions view lists the workspace
recommendations under `@recommended`. Oxc formats TypeScript files on save.

## Generate a local certificate

```sh
pnpm run tls:generate
```

The command creates a self-signed certificate for `localhost` and `127.0.0.1`
in `.tls/`. Git ignores this directory. Each developer generates their own
certificate and private key once.

The script looks for `openssl` on your PATH. If Git for Windows provides
OpenSSL and PowerShell cannot find it, set `OPENSSL` to the executable from
your Git installation before running the command:

```powershell
$env:OPENSSL = 'C:\Program Files\Git\usr\bin\openssl.exe'
pnpm run tls:generate
```

Before starting the API, prepare the [local PostgreSQL database](extras/compose/postgres/README.md)
and the [local Keycloak](extras/compose/keycloak/README.md). Without the
database password, the client secret or Keycloak's certificate, the server
stops at startup.

## Run the server

```sh
pnpm start
```

The server runs at <https://localhost:3000>. Stop it with Ctrl+C. Use
`pnpm dev` to restart automatically on TypeScript changes.

`NODE_ENV` in `.env` selects `development`, `test` or `production`. Without
it, the server runs as `production`. In `development` and `test`, the server
reloads the database from the CSV files when it starts, if `populate` is
`true` in `config.toml`. `QUERY /dev/db_populate` reloads it while the server
runs. In `production`, the route does not exist and nothing is reloaded.

`GET /rest` returns students in `content` and pagination details in `page`.
Use `last_name`, `email`, or `study_program` to filter the results. For example,
`/rest?last_name=Muster&page=1&size=1` asks for the first page with one result.
The URL counts pages from 1, and `page.number` in the JSON counts from 0.

`QUERY /auth/token` with a JSON body like
`{ "username": "admin", "password": "..." }` returns Keycloak's token response
with the `access_token`. Wrong login data returns 401. If Keycloak is not
available, it returns 503. The `[keycloak]` section of `config.toml` says where
the server reaches Keycloak and which issuer and audience the tokens must
have. The server trusts Keycloak's own certificate and keeps all other
certificate checks.

`GET /health/liveness` returns `{ "status": "up" }` while the server runs.
`GET /health/readiness` also checks the database. If the server cannot reach
it, the endpoint returns 503 with `{ "status": "down" }`. Both need no token,
so Docker and similar tools can call them.

All other endpoints need the `access_token` in the header
`Authorization: Bearer <access_token>`. Without a valid token, they return 401.
Users with the Keycloak role `admin` may use every endpoint. Users with the
role `student` may only read their own data with `GET /rest/:id`. Every other
request returns 403 for them, also for IDs that do not exist. The
[Bruno collection](extras/bruno/README.md) gets the tokens by itself.

The server uses HTTP/2 and TLS 1.3. Edit `config.toml` to change the port,
TLS paths, or HTTP/1.1 support. Relative TLS paths are resolved from the
directory containing `config.toml`. Restart the server after changing it.

## Docker image

The image builds on a hardened Node image, so sign in to `dhi.io` with your
Docker account first. Then build it:

```sh
docker build -t software-engineering-hono .
```

The image runs as a non-root user and only contains `src`, `package.json`
and the production dependencies. Pass in everything else when the container
starts: mount a `config.toml` at `/opt/app/config.toml`, mount the TLS key,
the TLS certificate, the database certificate and Keycloak's certificate at
the paths it names, and set `DB_PASSWORD` and `CLIENT_SECRET`. Relative paths are resolved from `/opt/app`, and user 1000
must be able to read the files. Without them, the server stops at startup.
The log file goes to `/opt/app/log`. On `docker stop`, the server lets
running requests finish for up to five seconds, closes the database
connection and exits. The image's health check calls the readiness endpoint,
so `docker ps` shows the container as `healthy` once the server can reach the
database.

## Docker Compose

Docker Compose runs the app in a container, together with PostgreSQL and
Keycloak. First set up the [local PostgreSQL database](extras/compose/postgres/README.md)
and the [local Keycloak](extras/compose/keycloak/README.md), and create the
certificate and `.env` as described above. Stop `pnpm dev`, because the
container uses port 3000. Then build the image and start everything:

```powershell
docker compose -f extras/compose/app/compose.yml up -d --build --wait
```

The app waits until PostgreSQL and Keycloak are ready and then runs at
<https://localhost:3000/rest>, as with `pnpm dev`. It reads its settings from
`extras/compose/app/config.toml`, `NODE_ENV`, the passwords and the client
secret from the root `.env`, and the key and certificate from `.tls`. It
reaches Keycloak at `keycloak:8443`, and its tokens still name
`localhost:8843` as the issuer, so tokens work both ways. In `development`, it reloads
the database on every start, so `pnpm run test:integration` also works against
the container. On Linux, the container's user must be able to read
`.tls/key.pem`, for example after `chmod a+r`.

```powershell
docker compose -f extras/compose/app/compose.yml logs app
docker compose -f extras/compose/app/compose.yml down
```

`down` removes the containers, and the database keeps its data. To work with
`pnpm dev` instead, start only PostgreSQL and Keycloak:

```powershell
docker compose -f extras/compose/backend/compose.yml up -d --wait
```

### Student notifications in Mailpit

Set `enabled = true` under `[mail]` in `config.toml` for `pnpm dev`, or in
`extras/compose/app/config.toml` when running the app in Docker Compose.
Restart the app after changing the setting. Both Compose commands above start
Mailpit. The local app reaches it on `127.0.0.1:1025` and the app container
uses `mailpit:1025`.

Send a valid `POST /rest` request, for example **New student** in Bruno.
Open [Mailpit](http://127.0.0.1:8025) to see the notification for the configured
`to` address. If Mailpit is unavailable, the student is still saved and the
request returns `201`. Set `enabled = false` to turn the notifications off.

## Development checks

| Command                     | Purpose                         |
| --------------------------- | ------------------------------- |
| `pnpm run fmt`              | Format project files with Oxfmt |
| `pnpm run fmt:check`        | Check formatting                |
| `pnpm run lint`             | Check code with Oxlint          |
| `pnpm run tsc`              | Check TypeScript types          |
| `pnpm test`                 | Run the unit tests              |
| `pnpm run test:integration` | Run the integration tests       |

The integration tests in `test/integration` need the running server
(`pnpm dev`) with `NODE_ENV` set to `development` or `test`, the local
database and Keycloak. Before they start, they log in as `admin` and
`mamu1011` with the test users' password from
`extras/compose/keycloak/.local/test-password.txt` and reload the database
from the CSV files.

CI runs all of these checks for every pull request and every push to `main`.
For the integration tests, it starts PostgreSQL, Keycloak and the server with
new certificates and dummy passwords. To download the PostgreSQL and Keycloak
images, it signs in to `dhi.io` with the repository secrets `DOCKER_USERNAME`
and `DOCKER_TOKEN`, a read-only Docker access token.

## Load test

```sh
pnpm run test:load
```

The command runs [k6](https://grafana.com/docs/k6/latest/) in Docker against
the server at `https://localhost:3000`, so k6 does not need to be installed.
Like the integration tests, it needs the running server with `NODE_ENV` set to
`development` or `test`, the local database and Keycloak. The test logs in as
`admin` and reloads the database from the CSV files. Then up to 50 users read
students by ID, also with `If-None-Match`, search them and create new ones.
Their number grows for 10 seconds, stays for 20 and drops again.

At the end, k6 shows the response times in `http_req_duration` and the failed
requests in `http_req_failed`. The command fails if more than 1% of the
requests or checks fail. Debug logging slows the server down, so set
`level = "info"` in `config.toml` for realistic times. With k6 installed,
`k6 run test/load/script.ts` runs the same test.

## Dependency checks

Run `pnpm outdated` before updating dependencies. It shows which packages
have newer versions. Review the changes, update the packages you need, and
run the development checks before opening a pull request.

Run `pnpm audit --prod` after changing production dependencies or when a
security advisory is reported. CI runs the same command and fails if it
finds a known vulnerability in the production dependency tree.

Keep Hono at `5.0.0-rc.0` and TypeScript at `7.1.0-beta` during routine
updates. They match the course example. A Hono upgrade needs a compatibility
check with `@hono/node-server` and the HTTPS endpoint. A TypeScript upgrade
needs a check of the compiler settings and type-aware Oxlint rules.

### OWASP Dependency-Check

Install the course Dependency-Check CLI and run `pnpm install --frozen-lockfile`.
The script uses the CLI and its shared data directory under `C:/Zimmermann`
on Windows or `/Zimmermann` on Linux and macOS.

For an NVD update, create a local `.dependency-check.properties` file at the
repository root and set `nvd.api.key` to your own NVD API key. Git ignores
that file.

```sh
pnpm run dependency-check
```

Open `.dependency-check-report/dependency-check-report.html` to review the
results. Git ignores the report directory. Update affected packages or
record why a finding does not apply. If the course database has already
been downloaded, `pnpm run dependency-check --cached` skips the database
update. The pnpm audit analyzer can still contact the npm registry.

## Code conventions

Use `.mts` for TypeScript modules and keep application setup in `src/app.mts`
separate from server startup in `src/index.mts`. Tests use the `.test.mts`
suffix. Follow the shared EditorConfig and Oxfmt settings. Work on a branch
and open a pull request with a Conventional Commits title such as
`docs: document local setup`.

## SonarQube

See the [local SonarQube setup](extras/compose/sonarqube/README.md) to start the container and analyze the project.

## Project manual

The [AsciiDoc project manual](extras/doc/projekthandbuch.adoc) describes the
architecture, API, services and data model. With Java and a local PlantUML
JAR, build the HTML and its diagrams from the repository root:

```powershell
pnpm run asciidoctor "C:/path/to/plantuml.jar"
```

Open `extras/doc/html/projekthandbuch.html`. The JAR shipped with the
PlantUML VS Code extension also works. Set `PLANTUML_JAR` to its path if
you want to run the command without passing the path each time.

## Monitoring

See the [Prometheus and Grafana setup](extras/compose/prometheus-grafana/README.md) for
the metrics endpoint, local Compose command and dashboard.
