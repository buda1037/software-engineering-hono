# Bruno

The `student` collection has requests for every endpoint, including the error
cases. Each request checks the status code and, where useful, the content type
and important fields.

## Open the collection

In the Bruno app or the Bruno extension for VS Code, choose _Open Collection_
and select `extras/bruno/student`. Then select the `Student` environment in the
top right. It sets `baseUrl` to `https://localhost:3000` and `keycloakUrl` to
`https://localhost:8843`. In the environment, set the two secrets:

- `clientSecret`: the content of `extras/compose/keycloak/.local/client-secret.txt`
- `password`: the content of `extras/compose/keycloak/.local/test-password.txt`

Bruno uses HTTP/1.1, so `allow_http1` in `config.toml` must stay `true`.

## Log in

The collection logs in to Keycloak as `admin` with Bruno's OAuth 2 settings
and sends the token with every request. Bruno gets the token by itself before
the first request. The _REST/As student_ folder logs in as the student
`mamu1011` instead. Each login has its own token ID, so Bruno keeps the two
tokens apart. The requests _without token_ and _with invalid token_ check the
401 responses. The _Admin/Health_ requests send no token, because the health
endpoints need none.

## Self-signed certificates

The local server and Keycloak use self-signed certificates. Bruno accepts only
one custom CA certificate file, so combine both into `.tls/bruno-ca.crt`. Git
ignores `.tls/`.

```sh
cat .tls/certificate.crt extras/compose/keycloak/.local/server.crt > .tls/bruno-ca.crt
```

In PowerShell:

```powershell
Get-Content .tls/certificate.crt, extras/compose/keycloak/.local/server.crt | Set-Content .tls/bruno-ca.crt
```

In Bruno's settings, either add `.tls/bruno-ca.crt` as a custom CA
certificate, or turn off SSL/TLS certificate verification. Only do this for
the local server. Combine the files again after creating new certificates.

## Rules

- Each new endpoint gets requests for its normal case and its error cases.
- Never save passwords, client secrets or tokens as normal variables. Add them
  to an environment and mark them as _Secret_. Bruno then stores their values
  outside the repository.
- _New student_ creates a new matriculation number and email for every run, so
  it can be sent more than once. Reload the database to remove the new students.
- _Invalid JSON_ has no `Content-Type: application/json` header on purpose.
  With that header, Bruno turns invalid JSON into a valid JSON string.

## Update a student

1. Run **Dev > Reload database** to restore the seed data and its versions.
2. Run **REST > Search by ID > Existing ID 1**. The first ETag is `"0"`.
3. Run **REST > Update > Update ID 1**. It sends `If-Match: "0"` and returns
   `204` with `ETag: "1"`. **Repeat original version** then returns `412`.
4. Run **REST > Search by ID > ID 2 with If-None-Match** to get `304` with
   an empty body. The other update requests check the error cases.

Reload the database again before repeating the successful update.

## Delete a student

Create a test student with **REST > Create > New student**. Copy the ID from
the `Location` response header into the path parameter of **REST > Delete >
Delete student** and send it as admin. Both the first DELETE and a repeat
return `204`. A GET for the deleted ID returns `404`.

## Upload and download a file

For an existing local database, run the PostgreSQL initialization command again
to add the file table. In Bruno open **REST > Files > Upload file**, select a
small local file in the multipart field `file`, and send the request as admin.
**Download file** reads the result for the same student ID.

To test replacement, send **Upload file** a second time with a different file.
For the error requests, choose both files in **Upload two files**, a file larger
than 10 MiB in **Upload oversized file**, or a small file in **Upload to
unknown ID**. Once ID 1 has a file, **As student > Download own file** works
with the student token. Uploading with that token returns `403`.
