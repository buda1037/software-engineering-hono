\getenv keycloak_password KEYCLOAK_PASSWORD

SELECT format('CREATE USER keycloak PASSWORD %L', :'keycloak_password')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'keycloak')
\gexec

SELECT 'CREATE DATABASE keycloak OWNER keycloak'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'keycloak')
\gexec

-- Keycloak keeps its tables in its own schema.
ALTER ROLE keycloak SET search_path = keycloak;
