// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { type Pageable } from './pageable.mts';
import { type SearchParameters } from './search-parameters.mts';
import { toStudentDto } from './student-dto.mts';

const students = [
    {
        id: 1,
        matriculation_number: '123456',
        username: 'mamu1011',
        first_name: 'Max',
        last_name: 'Mustermann',
        gender: 'MALE',
        date_of_birth: '2004-05-17',
        email: 'max.mustermann@example.com',
        study_program: 'WIRTSCHAFTSINFORMATIK',
        enrollment_date: '2024-10-01',
        address: {
            street: 'Musterstraße',
            house_number: '1a',
            postal_code: '76133',
            city: 'Karlsruhe',
        },
        exam_results: [
            { module: 'Software Engineering', grade: 1.3, ects: 5, exam_date: '2026-07-20' },
            { module: 'Datenbanken', grade: 2, ects: 5, exam_date: '2026-07-24' },
        ],
    },
    {
        id: 2,
        matriculation_number: '654321',
        username: null,
        first_name: 'Erika',
        last_name: 'Musterfrau',
        gender: 'FEMALE',
        date_of_birth: '2003-08-12',
        email: 'erika.musterfrau@example.com',
        study_program: 'DATA_SCIENCE',
        enrollment_date: '2023-10-01',
        address: {
            street: 'Beispielstraße',
            house_number: '2',
            postal_code: '76135',
            city: 'Karlsruhe',
        },
        exam_results: [],
    },
];

export const findAll = () => students;

export const findById = async (id: number) => {
    const { db } = await import('../../config/db.mts');
    const student = await db.query.studentTable.findFirst({
        where: { id },
        with: { address: true, examResults: true },
    });

    return student === undefined ? undefined : toStudentDto(student);
};

export const find = (search: SearchParameters, pageable: Pageable) => {
    const { last_name: lastName, email, study_program: studyProgram } = search;
    const matches = students.filter(
        (student) =>
            (lastName === undefined ||
                student.last_name.toLowerCase().includes(lastName.toLowerCase())) &&
            (email === undefined || student.email === email) &&
            (studyProgram === undefined || student.study_program === studyProgram),
    );

    const start = pageable.number * pageable.size;
    return {
        content: matches.slice(start, start + pageable.size),
        totalElements: matches.length,
    };
};
