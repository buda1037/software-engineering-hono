ALTER TABLE student.address
    DROP CONSTRAINT address_student_id_fkey,
    ADD CONSTRAINT address_student_id_fkey
        FOREIGN KEY (student_id) REFERENCES student.student(id) ON DELETE CASCADE;

ALTER TABLE student.exam_result
    DROP CONSTRAINT exam_result_student_id_fkey,
    ADD CONSTRAINT exam_result_student_id_fkey
        FOREIGN KEY (student_id) REFERENCES student.student(id) ON DELETE CASCADE;
