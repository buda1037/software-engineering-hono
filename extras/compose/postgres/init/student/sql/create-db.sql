\getenv student_password STUDENT_PASSWORD

SELECT format('CREATE USER student PASSWORD %L', :'student_password')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'student')
\gexec

SELECT 'CREATE DATABASE student OWNER student'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'student')
\gexec
