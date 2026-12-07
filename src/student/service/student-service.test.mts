// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { beforeEach, describe, expect, test, vi } from 'vitest';
import { find, findById } from './student-service.mts';
import { PgDialect } from 'drizzle-orm/pg-core';
import { type SQL, sql } from 'drizzle-orm';
import { studentTable } from '../../db/schema.mts';

const { count, findFirst, findMany } = vi.hoisted(() => ({
    count: vi.fn<(table: unknown, where: SQL) => Promise<number>>(),
    findFirst: vi.fn<(query: unknown) => Promise<unknown>>(),
    findMany: vi.fn<(query: unknown) => Promise<unknown[]>>(),
}));

vi.mock('../../config/db.mts', () => ({
    db: { $count: count, query: { studentTable: { findFirst, findMany } } },
}));

const row = {
    id: 1,
    matriculationNumber: '123456',
    username: 'mamu1011',
    firstName: 'Max',
    lastName: 'Mustermann',
    gender: 'MALE',
    dateOfBirth: '2004-05-17',
    email: 'max.mustermann@example.com',
    studyProgram: 'WIRTSCHAFTSINFORMATIK',
    enrollmentDate: '2024-10-01',
    version: 0,
    address: {
        id: 1,
        street: 'Musterstraße',
        houseNumber: '1a',
        postalCode: '76133',
        city: 'Karlsruhe',
        studentId: 1,
    },
    examResults: [
        {
            id: 1,
            module: 'Software Engineering',
            grade: 1.3,
            ects: 5,
            examDate: '2026-07-20',
            studentId: 1,
        },
    ],
};

const dto = {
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
    ],
};

describe('student-service: findById', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    test('returns the student with address and exam results', async () => {
        // given
        findFirst.mockResolvedValueOnce(row);

        // when
        const student = await findById(1);

        // then
        expect(student).toStrictEqual({ ...dto, version: 0 });
        expect(findFirst).toHaveBeenCalledWith({
            where: { id: 1 },
            with: { address: true, examResults: true },
        });
    });

    test('returns a student without an address', async () => {
        // given
        findFirst.mockResolvedValueOnce({ ...row, address: null, examResults: [] });

        // when
        const student = await findById(1);

        // then
        expect(student).toMatchObject({ address: null, exam_results: [] });
    });

    test('returns undefined for an unknown ID', async () => {
        // given
        findFirst.mockResolvedValueOnce(undefined);

        // when / then
        await expect(findById(999)).resolves.toBeUndefined();
    });
});

describe('student-service: find', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    test('loads one page in a fixed order and counts all matches', async () => {
        // given
        count.mockResolvedValueOnce(2);
        findMany.mockResolvedValueOnce([row]);

        // when
        const page = await find({ last_name: 'Muster' }, { number: 1, size: 1 });

        // then
        expect(page).toStrictEqual({ content: [dto], totalElements: 2 });
        const [table, where] = count.mock.calls[0] ?? [];
        expect(table).toBe(studentTable);
        expect(new PgDialect().sqlToQuery(where ?? sql``).params).toStrictEqual(['%Muster%']);
        expect(findMany).toHaveBeenCalledWith(
            expect.objectContaining({
                orderBy: { id: 'asc' },
                offset: 1,
                limit: 1,
                with: { address: true, examResults: true },
            }),
        );
    });

    test.each([
        ['no matches', 0, 0],
        ['a page after the last one', 2, 1],
    ])('does not load a page for %s', async (_, total, number) => {
        // given
        count.mockResolvedValueOnce(total);

        // when
        const page = await find({}, { number, size: 2 });

        // then
        expect(page).toStrictEqual({ content: [], totalElements: total });
        expect(findMany).not.toHaveBeenCalled();
    });

    test('passes database errors on', async () => {
        // given
        const error = new Error('connection refused');
        count.mockRejectedValueOnce(error);

        // when / then
        await expect(find({}, { number: 0, size: 5 })).rejects.toBe(error);
    });
});
