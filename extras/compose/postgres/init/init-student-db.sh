#!/bin/sh
set -eu

export PGPASSWORD="$(cat /run/secrets/postgres_password)"
export STUDENT_PASSWORD="$(cat /run/secrets/student_password)"
test -n "$STUDENT_PASSWORD"

sql=/init/student/sql
psql --username=postgres --dbname=postgres --set=ON_ERROR_STOP=1 --file="$sql/create-db.sql"
unset STUDENT_PASSWORD

psql --username=postgres --dbname=student --set=ON_ERROR_STOP=1 --single-transaction --file=- <<'SQL'
SELECT to_regclass('student.student') IS NOT NULL AS initialized \gset
\if :initialized
    \echo Student database already initialized.
\else
    SET ROLE student;
    \i /init/student/sql/create-schema.sql
    SET search_path TO student;
    \i /init/student/sql/create-table.sql
    RESET ROLE;
    \i /init/student/sql/copy-csv.sql
\endif
SET ROLE student;
\i /init/student/sql/add-version.sql
\i /init/student/sql/add-delete-cascade.sql
\i /init/student/sql/create-student-file.sql
SQL
