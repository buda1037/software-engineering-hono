COPY student.student FROM '/init/student/csv/student.csv' (FORMAT csv, DELIMITER ';', HEADER true);
COPY student.address FROM '/init/student/csv/address.csv' (FORMAT csv, DELIMITER ';', HEADER true);
COPY student.exam_result FROM '/init/student/csv/exam_result.csv' (FORMAT csv, DELIMITER ';', HEADER true);
