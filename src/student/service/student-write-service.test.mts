// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { addressTable, examResultTable, studentTable } from '../../db/schema.mts';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { DatabaseError } from 'pg';
import { type StudentCreate } from './student-create.mts';
import { UniqueValueError } from './errors.mts';
import { create } from './student-write-service.mts';
import { sendmail } from '../../mail/sendmail.mts';

const { transaction, insert, values } = vi.hoisted(() => ({
    transaction: vi.fn(),
    insert: vi.fn<(table: unknown) => unknown>(),
    values: vi.fn<(row: unknown) => unknown>(),
}));

vi.mock('../../config/db.mts', () => ({ db: { transaction } }));
vi.mock('../../mail/sendmail.mts', () => ({ sendmail: vi.fn() }));

const student: StudentCreate = {
    matriculation_number: '234567',
    first_name: 'Ayşe',
    last_name: 'Özdemir',
    date_of_birth: '2005-03-14',
    email: 'ayse.oezdemir@example.com',
    study_program: 'DATA_SCIENCE',
    enrollment_date: '2025-10-01',
    address: {
        street: 'Moltkestraße',
        house_number: '30',
        postal_code: '76133',
        city: 'Karlsruhe',
    },
    exam_results: [
        { module: 'Statistik', grade: 1.7, ects: 5, exam_date: '2026-02-10' },
        { module: 'Programmieren', grade: 2.3, ects: 6, exam_date: '2026-02-12' },
    ],
};

const databaseError = (code: string, constraint: string) => {
    const cause = new DatabaseError('error', 0, 'error');
    cause.code = code;
    cause.constraint = constraint;
    return new Error('Failed query', { cause });
};

describe('student-write-service: create', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        insert.mockReturnValue({ values });
        values.mockReturnValue({ returning: vi.fn().mockResolvedValue([{ id: 1000 }]) });
        transaction.mockImplementation(
            async (callback: (tx: { insert: typeof insert }) => unknown) => callback({ insert }),
        );
    });

    test('saves the student, the address and all exam results in one transaction', async () => {
        // when
        const id = await create(student);

        // then
        expect(id).toBe(1000);
        expect(sendmail).toHaveBeenCalledWith('New student', 'Student 1000 was created.');
        expect(transaction).toHaveBeenCalledOnce();
        expect(insert.mock.calls.map(([table]) => table)).toStrictEqual([
            studentTable,
            addressTable,
            examResultTable,
        ]);
        expect(values).toHaveBeenNthCalledWith(1, {
            matriculationNumber: '234567',
            username: null,
            firstName: 'Ayşe',
            lastName: 'Özdemir',
            gender: null,
            dateOfBirth: '2005-03-14',
            email: 'ayse.oezdemir@example.com',
            studyProgram: 'DATA_SCIENCE',
            enrollmentDate: '2025-10-01',
        });
        expect(values).toHaveBeenNthCalledWith(2, {
            street: 'Moltkestraße',
            houseNumber: '30',
            postalCode: '76133',
            city: 'Karlsruhe',
            studentId: 1000,
        });
        expect(values).toHaveBeenNthCalledWith(3, [
            { module: 'Statistik', grade: 1.7, ects: 5, examDate: '2026-02-10', studentId: 1000 },
            {
                module: 'Programmieren',
                grade: 2.3,
                ects: 6,
                examDate: '2026-02-12',
                studentId: 1000,
            },
        ]);
    });

    test('saves a student without exam results', async () => {
        // when
        await create({ ...student, exam_results: [] });

        // then
        expect(insert.mock.calls.map(([table]) => table)).toStrictEqual([
            studentTable,
            addressTable,
        ]);
    });

    test('fails when the database returns no ID', async () => {
        // given
        values.mockReturnValueOnce({ returning: vi.fn().mockResolvedValue([]) });

        // when / then
        await expect(create(student)).rejects.toThrow('The student was not saved.');
        expect(insert).toHaveBeenCalledOnce();
        expect(sendmail).not.toHaveBeenCalled();
    });

    test.each([
        ['student_matriculation_number_key', 'matriculation_number'],
        ['student_username_key', 'username'],
        ['student_email_key', 'email'],
    ])('turns a duplicate %s into a UniqueValueError', async (constraint, field) => {
        // given
        transaction.mockRejectedValueOnce(databaseError('23505', constraint));

        // when / then
        const error = await create(student).catch((thrown: unknown) => thrown);
        expect(error).toBeInstanceOf(UniqueValueError);
        expect(error).toMatchObject({ field, message: `The ${field} already exists.` });
    });

    test.each([
        ['another unique constraint', databaseError('23505', 'address_student_id_key')],
        ['another database error', databaseError('23503', 'address_student_id_fkey')],
        ['a connection error', new Error('connection refused')],
    ])('passes %s on unchanged', async (_, error) => {
        // given
        transaction.mockRejectedValueOnce(error);

        // when / then
        await expect(create(student)).rejects.toBe(error);
    });
});
