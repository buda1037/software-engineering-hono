# Software Engineering with Hono

A Hono and TypeScript REST API for the Software Engineering project. It manages
students in PostgreSQL, and users log in with Keycloak. The
[project manual](extras/doc/projekthandbuch.adoc) lists all endpoints and who
may call them.

## Prerequisites

- Git and VS Code with the recommended workspace extensions
- Node.js 26.13.0 or a newer release in the 26.x series
- pnpm 12.26.0, as specified in `package.json`
- OpenSSL 3 for generating a local development certificate
- Docker with Compose. The images come from `dhi.io`, so sign in once with
  `docker login dhi.io` and your Docker account.

## Set up the project

```sh
git clone https://github.com/buda1037/software-engineering-hono.git
cd software-engineering-hono
pnpm install --frozen-lockfile
pnpm run tls:generate
```

`tls:generate` creates a self-signed certificate for `localhost` in `.tls/`,
which Git ignores. If PowerShell cannot find `openssl`, use the one from Git
for Windows:

```powershell
$env:OPENSSL = 'C:\Program Files\Git\usr\bin\openssl.exe'
pnpm run tls:generate
```

Then set up the [local PostgreSQL database](extras/compose/postgres/README.md)
and the [local Keycloak](extras/compose/keycloak/README.md).

## Run the server

```sh
pnpm dev
```

The server runs at <https://localhost:3000> and restarts on changes.
`pnpm start` runs it without restarting. The settings are in `config.toml`,
and `NODE_ENV` and the passwords are in `.env`. In `development` and `test`,
`populate = true` reloads the database from the CSV files at every start.
Without `NODE_ENV`, the server runs as `production` and never reloads.

Get a token with `QUERY /auth/token` and send it as
`Authorization: Bearer <access_token>`. Only `/auth/token`, `/health` and
`/prometheus` work without one. The [Bruno collection](extras/bruno/README.md)
gets the tokens by itself.

## Docker

```sh
docker build -t software-engineering-hono .
```

The image runs as a non-root user and only contains `src`, `package.json` and
the production dependencies. It needs a `config.toml` at `/opt/app/config.toml`
and the certificate files it names, plus `DB_PASSWORD` and `CLIENT_SECRET`.

Docker Compose runs the image together with PostgreSQL, Keycloak and Mailpit.
Stop `pnpm dev` first, because the container also uses port 3000:

```powershell
docker compose -f extras/compose/app/compose.yml up -d --build --wait
docker compose -f extras/compose/app/compose.yml down
```

The container reads `extras/compose/app/config.toml`, the root `.env` and
`.tls`. On Linux, its user must be able to read `.tls/key.pem`, for example
after `chmod a+r`. For `pnpm dev`, start only the services it needs:

```powershell
docker compose -f extras/compose/backend/compose.yml up -d --wait
```

To get a mail for each new student, set `enabled = true` under `[mail]` in the
`config.toml` the app uses and restart it. [Mailpit](http://127.0.0.1:8025)
shows the mails.

## Development checks

| Command                     | Purpose                         |
| --------------------------- | ------------------------------- |
| `pnpm run fmt`              | Format project files with Oxfmt |
| `pnpm run fmt:check`        | Check formatting                |
| `pnpm run lint`             | Check code with Oxlint          |
| `pnpm run tsc`              | Check TypeScript types          |
| `pnpm test`                 | Run the unit tests              |
| `pnpm run test:integration` | Run the integration tests       |
| `pnpm run test:load`        | Run the k6 load test in Docker  |

The integration and load tests need the running server with `NODE_ENV` set to
`development` or `test`, the database and Keycloak. They log in and reload the
database first. The load test fails if more than 1% of its requests or checks
fail. Set `level = "info"` in `config.toml` for realistic times.

CI runs all checks except the load test, plus `pnpm audit --prod`, for every
pull request and every push to `main`. It signs in to `dhi.io` with the
repository secrets `DOCKER_USERNAME` and `DOCKER_TOKEN`.

## Dependency checks

`pnpm outdated` lists newer versions. `pnpm audit --prod` checks the
production dependencies for known vulnerabilities, as CI does. Keep Hono at
`5.0.0-rc.0` and TypeScript at `7.1.0-beta`, because they match the course
example.

For the OWASP Dependency-Check, install the course CLI under `C:/Zimmermann`
(`/Zimmermann` on Linux and macOS) and put your NVD API key as `nvd.api.key`
in a local `.dependency-check.properties`, which Git ignores. Then run
`pnpm run dependency-check` and open
`.dependency-check-report/dependency-check-report.html`.

## Code conventions

TypeScript modules end in `.mts`, tests in `.test.mts`. Work on a branch and
open a pull request with a Conventional Commits title such as
`docs: document local setup`.

## More documentation

- [Project manual](extras/doc/projekthandbuch.adoc). With Java and a PlantUML
  JAR, `pnpm run asciidoctor "C:/path/to/plantuml.jar"` builds it into
  `extras/doc/html`.
- [SonarQube](extras/compose/sonarqube/README.md)
- [Prometheus and Grafana](extras/compose/prometheus-grafana/README.md)
