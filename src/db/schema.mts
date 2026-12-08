// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import {
    customType,
    date,
    index,
    integer,
    numeric,
    pgSchema,
    text,
    unique,
} from 'drizzle-orm/pg-core';

export const studentSchema = pgSchema('student');
export const gender = studentSchema.enum('gender', ['MALE', 'FEMALE', 'DIVERSE']);
export const studyProgram = studentSchema.enum('studyprogram', [
    'WIRTSCHAFTSINFORMATIK',
    'INTERNATIONALES_IT_BUSINESS',
    'DATA_SCIENCE',
]);

export const studentTable = studentSchema.table(
    'student',
    {
        id: integer().primaryKey().generatedByDefaultAsIdentity({ startWith: 1000 }),
        matriculationNumber: text('matriculation_number').notNull(),
        username: text(),
        firstName: text('first_name').notNull(),
        lastName: text('last_name').notNull(),
        gender: gender(),
        dateOfBirth: date('date_of_birth').notNull(),
        email: text().notNull(),
        studyProgram: studyProgram('study_program').notNull(),
        enrollmentDate: date('enrollment_date').notNull(),
        version: integer().default(0).notNull(),
    },
    (table) => [
        unique('student_matriculation_number_key').on(table.matriculationNumber),
        unique('student_username_key').on(table.username),
        unique('student_email_key').on(table.email),
        index('student_last_name_idx').on(table.lastName),
    ],
);

export const addressTable = studentSchema.table(
    'address',
    {
        id: integer().primaryKey().generatedByDefaultAsIdentity({ startWith: 1000 }),
        street: text().notNull(),
        houseNumber: text('house_number').notNull(),
        postalCode: text('postal_code').notNull(),
        city: text().notNull(),
        studentId: integer('student_id')
            .notNull()
            .references(() => studentTable.id, { onDelete: 'cascade' }),
    },
    (table) => [
        unique('address_student_id_key').on(table.studentId),
        index('address_postal_code_idx').on(table.postalCode),
    ],
);

export const examResultTable = studentSchema.table(
    'exam_result',
    {
        id: integer().primaryKey().generatedByDefaultAsIdentity({ startWith: 1000 }),
        module: text().notNull(),
        grade: numeric({ precision: 2, scale: 1, mode: 'number' }).notNull(),
        ects: integer().notNull(),
        examDate: date('exam_date').notNull(),
        studentId: integer('student_id')
            .notNull()
            .references(() => studentTable.id, { onDelete: 'cascade' }),
    },
    (table) => [index('exam_result_student_id_idx').on(table.studentId)],
);

export const studentFileTable = studentSchema.table('student_file', {
    studentId: integer('student_id')
        .primaryKey()
        .references(() => studentTable.id, { onDelete: 'cascade' }),
    filename: text().notNull(),
    mimetype: text().notNull(),
    data: customType<{ data: Buffer }>({ dataType: () => 'bytea' })().notNull(),
});
