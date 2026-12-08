# Prometheus and Grafana

Start the local HTTPS app on port 3000 as described in the project README.
From the repository root, start the monitoring services:

```powershell
docker compose -f extras/compose/prometheus-grafana/compose.yml up -d
```

Open [Prometheus targets](http://localhost:9090/targets) and check that the
`student` target is UP. Prometheus uses the app's local TLS certificate.
Open the [Student API dashboard](http://localhost:3333/d/student-api)
after sending a few requests, for example through Bruno. The dashboard
shows request counts and the average response time per route.

The metrics endpoint is `https://localhost:3000/prometheus`.
Existing IDs use the same route label, for example `/rest/:id`.
Docker stores measurements and Grafana state in named volumes.
