# SonarQube

Start Docker Desktop, then start SonarQube from the repository root:

```sh
docker compose -f extras/compose/sonarqube/compose.yml up -d
```

Open <http://127.0.0.1:9000/> once SonarQube has finished starting. On a
fresh instance, sign in with the initial admin account and change its
password when prompted. Create a local project with the key
`software-engineering-hono` and generate a project analysis token.

The scanner uses the course installation under `C:/Zimmermann/sonar-scanner`
(on Windows) or `/Zimmermann/sonar-scanner` (on Linux/macOS).
Provide the token in the current PowerShell session and run the scanner:

```powershell
$secret = Read-Host 'SonarQube token' -AsSecureString
$env:SONAR_TOKEN = [System.Net.NetworkCredential]::new('', $secret).Password
pnpm run sonar
Remove-Item Env:SONAR_TOKEN
```

Review the results in the local SonarQube project. Stop the container when
finished. The named volumes retain the analysis results.

```sh
docker compose -f extras/compose/sonarqube/compose.yml stop
```
