# Bruno

The `student` collection has requests for every endpoint, including the error
cases. Each request checks the status code and, where useful, the content type
and important fields.

## Open the collection

In the Bruno app or the Bruno extension for VS Code, choose _Open Collection_
and select `extras/bruno/student`. Then select the `local` environment in the
top right. It sets `baseUrl` to `https://localhost:3000`.

Bruno uses HTTP/1.1, so `allow_http1` in `config.toml` must stay `true`.

## Self-signed certificate

The local server uses the self-signed certificate from `pnpm run tls:generate`.
In Bruno's settings, either add `.tls/certificate.crt` as a custom CA
certificate, or turn off SSL/TLS certificate verification. Only do this for
the local server.

## Rules

- Each new endpoint gets requests for its normal case and its error cases.
- Never save passwords, client secrets or tokens as normal variables. Add them
  to an environment and mark them as _Secret_. Bruno then stores their values
  outside the repository.
- _New student_ creates a new matriculation number and email for every run, so
  it can be sent more than once. Reload the database to remove the new students.
- _Invalid JSON_ has no `Content-Type: application/json` header on purpose.
  With that header, Bruno turns invalid JSON into a valid JSON string.
