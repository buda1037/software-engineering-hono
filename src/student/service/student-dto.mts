// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { type addressTable, type examResultTable, type studentTable } from '../../db/schema.mts';

type StudentRow = typeof studentTable.$inferSelect & {
    address: typeof addressTable.$inferSelect | null;
    examResults: (typeof examResultTable.$inferSelect)[];
};

export const toStudentDto = (student: StudentRow) => {
    const { address, examResults } = student;

    return {
        id: student.id,
        matriculation_number: student.matriculationNumber,
        username: student.username,
        first_name: student.firstName,
        last_name: student.lastName,
        gender: student.gender,
        date_of_birth: student.dateOfBirth,
        email: student.email,
        study_program: student.studyProgram,
        enrollment_date: student.enrollmentDate,
        address:
            address === null
                ? null
                : {
                      street: address.street,
                      house_number: address.houseNumber,
                      postal_code: address.postalCode,
                      city: address.city,
                  },
        exam_results: examResults.map(({ module, grade, ects, examDate }) => ({
            module,
            grade,
            ects,
            exam_date: examDate,
        })),
    };
};
