-- Call with search_path set to student, for example from the server's reload.

-- https://www.postgresql.org/docs/current/sql-droptable.html
DROP TABLE IF EXISTS student_file;
DROP TABLE IF EXISTS exam_result;
DROP TABLE IF EXISTS address;
DROP TABLE IF EXISTS student;

-- https://www.postgresql.org/docs/current/sql-droptype.html
DROP TYPE IF EXISTS studyprogram;
DROP TYPE IF EXISTS gender;
