CREATE TABLE IF NOT EXISTS student.student_file (
    student_id INTEGER PRIMARY KEY REFERENCES student.student(id) ON DELETE CASCADE,
    filename   TEXT NOT NULL,
    mimetype   TEXT NOT NULL,
    data       BYTEA NOT NULL
);
