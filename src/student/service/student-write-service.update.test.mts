// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { beforeEach, describe, expect, test, vi } from 'vitest';
import { type StudentUpdate } from './student-create.mts';
import { update } from './student-write-service.mts';

const { returning, findFirst } = vi.hoisted(() => ({
    returning: vi.fn(),
    findFirst: vi.fn(),
}));

vi.mock('../../config/db.mts', () => ({
    db: {
        update: () => ({ set: () => ({ where: () => ({ returning }) }) }),
        query: { studentTable: { findFirst } },
    },
}));

const student: StudentUpdate = {
    matriculation_number: '123456',
    first_name: 'Max',
    last_name: 'Mustermann',
    date_of_birth: '2004-05-17',
    email: 'max.mustermann@example.com',
    study_program: 'WIRTSCHAFTSINFORMATIK',
    enrollment_date: '2024-10-01',
};

describe('student-write-service: update', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    test('returns the new version after updating', async () => {
        // given
        returning.mockResolvedValueOnce([{ version: 1 }]);

        // when
        const result = await update(1, student, 0);

        // then
        expect(result).toBe(1);
        expect(findFirst).not.toHaveBeenCalled();
    });

    test('recognizes an old version', async () => {
        // given
        returning.mockResolvedValueOnce([]);
        findFirst.mockResolvedValueOnce({ id: 1 });

        // when / then
        await expect(update(1, student, 0)).resolves.toBe('version-mismatch');
    });

    test('recognizes an unknown student', async () => {
        // given
        returning.mockResolvedValueOnce([]);
        findFirst.mockResolvedValueOnce(undefined);

        // when / then
        await expect(update(999, student, 0)).resolves.toBe('not-found');
    });
});
