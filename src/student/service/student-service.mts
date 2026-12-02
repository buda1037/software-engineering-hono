// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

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

export const findById = (id: number) => students.find((student) => student.id === id);
