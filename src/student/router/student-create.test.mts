// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { beforeEach, describe, expect, test, vi } from 'vitest';
import { DatabaseError } from 'pg';
import { app } from '../../app.mts';

vi.mock(
    '../../security/roles-required.mts',
    () => import('../../../test/mocks/roles-required.mts'),
);

const { transaction, values } = vi.hoisted(() => ({
    transaction: vi.fn(),
    values: vi.fn(),
}));

vi.mock('../../config/db.mts', () => ({ db: { transaction } }));

const tx = { insert: () => ({ values }) };

const student = {
    matriculation_number: '234567',
    username: 'oezd1012',
    first_name: 'Ayşe',
    last_name: 'Özdemir',
    gender: 'FEMALE',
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

const post = (body: string) =>
    app.request('/rest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
    });

const duplicate = (constraint: string) => {
    const cause = new DatabaseError('duplicate key value violates unique constraint', 0, 'error');
    cause.code = '23505';
    cause.constraint = constraint;
    return new Error('Failed query', { cause });
};

describe('POST /rest', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        values.mockReturnValue({ returning: vi.fn().mockResolvedValue([{ id: 1000 }]) });
        transaction.mockImplementation(async (callback: (t: typeof tx) => Promise<number>) =>
            callback(tx),
        );
    });

    test('saves a student and returns 201 with a Location header', async () => {
        // when
        const response = await post(JSON.stringify(student));

        // then
        expect(response.status).toBe(201);
        expect(response.headers.get('Location')).toBe('http://localhost/rest/1000');
        expect(transaction).toHaveBeenCalledOnce();
        expect(values).toHaveBeenCalledTimes(3);
        expect(values).toHaveBeenNthCalledWith(1, expect.objectContaining({ lastName: 'Özdemir' }));
        expect(values).toHaveBeenNthCalledWith(
            2,
            expect.objectContaining({ postalCode: '76133', studentId: 1000 }),
        );
        expect(values).toHaveBeenNthCalledWith(3, [
            {
                module: 'Statistik',
                grade: 1.7,
                ects: 5,
                examDate: '2026-02-10',
                studentId: 1000,
            },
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
        // given
        const { exam_results: _, ...withoutExamResults } = student;

        // when
        const response = await post(JSON.stringify(withoutExamResults));

        // then
        expect(response.status).toBe(201);
        expect(values).toHaveBeenCalledTimes(2);
    });

    test.each([
        ['an unknown field', { id: 1 }],
        ['a missing last name', { last_name: undefined }],
        ['a name with digits', { first_name: 'Max1' }],
        ['an invalid email', { email: 'max.example.com' }],
        ['an invalid date', { date_of_birth: '2005-02-30' }],
        ['an unknown study program', { study_program: 'MEDICINE' }],
        ['an invalid postal code', { address: { ...student.address, postal_code: '7613' } }],
        ['an invalid grade', { exam_results: [{ ...student.exam_results[0], grade: 1.75 }] }],
    ])('returns 422 for %s', async (_, change) => {
        // when
        const response = await post(JSON.stringify({ ...student, ...change }));

        // then
        expect(response.status).toBe(422);
        expect(response.headers.get('Content-Type')).toBe('application/problem+json');
        await expect(response.json()).resolves.toMatchObject({
            title: 'Unprocessable Entity',
            status: 422,
            errors: [expect.objectContaining({ message: expect.any(String) })],
        });
        expect(transaction).not.toHaveBeenCalled();
    });

    test('returns 400 for invalid JSON', async () => {
        // when
        const response = await post('{"first_name":');

        // then
        expect(response.status).toBe(400);
        await expect(response.json()).resolves.toStrictEqual({
            type: 'about:blank',
            title: 'Bad Request',
            status: 400,
        });
        expect(transaction).not.toHaveBeenCalled();
    });

    test.each([
        ['student_matriculation_number_key', 'matriculation_number'],
        ['student_username_key', 'username'],
        ['student_email_key', 'email'],
    ])('returns 422 when %s is violated', async (constraint, field) => {
        // given
        transaction.mockRejectedValueOnce(duplicate(constraint));

        // when
        const response = await post(JSON.stringify(student));

        // then
        expect(response.status).toBe(422);
        await expect(response.json()).resolves.toStrictEqual({
            type: 'about:blank',
            title: 'Unprocessable Entity',
            status: 422,
            detail: `The ${field} already exists.`,
        });
    });
});
