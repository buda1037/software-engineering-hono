# Bruno

The `student` collection has requests for every endpoint, including the error
cases. Each request checks the status code and, where useful, the content type
and important fields.

## Open the collection

In the Bruno app or the Bruno extension for VS Code, choose _Open Collection_
and select `extras/bruno/student`. Then select the `Student` environment in the
top right and set its two secrets:

- `clientSecret`: the content of `extras/compose/keycloak/.local/client-secret.txt`
- `password`: the content of `extras/compose/keycloak/.local/test-password.txt`

Bruno uses HTTP/1.1, so `allow_http1` in `config.toml` must stay `true`.

The collection logs in to Keycloak as `admin` by itself and sends the token
with every request. The _REST/As student_ folder logs in as the student
`mamu1011` instead. The _Admin_ requests send no token, because the health and
metrics endpoints need none.

## Self-signed certificates

Bruno accepts only one custom CA certificate file, so combine the server's and
Keycloak's certificates into `.tls/bruno-ca.crt`:

```powershell
Get-Content .tls/certificate.crt, extras/compose/keycloak/.local/server.crt | Set-Content .tls/bruno-ca.crt
```

In Bruno's settings, add `.tls/bruno-ca.crt` as a custom CA certificate, or
turn off certificate verification for the local server. Combine the files
again after creating new certificates.

## Rules

- Each new endpoint gets requests for its normal case and its error cases.
- Save passwords, client secrets and tokens only as _Secret_ environment
  variables, so Bruno stores them outside the repository.
- _Invalid JSON_ has no `Content-Type: application/json` header on purpose.
  With that header, Bruno turns invalid JSON into a valid JSON string.

## Manual checks

- **Update:** run **Dev > Reload database** first, so ID 1 has the version
  `"0"`. **REST > Update > Update ID 1** then returns `204` with `ETag: "1"`,
  and **Repeat original version** returns `412`.
- **Delete:** copy the ID from the `Location` header of **REST > Create > New
  student** into **REST > Delete > Delete student**. A repeated DELETE also
  returns `204`.
- **Files:** select a small file in the field `file` of **REST > Files >
  Upload file**. **Download file** then returns it, for the student also
  **As student > Download own file**.
