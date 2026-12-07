// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { afterAll, describe, expect, inject, test } from 'vitest';
import { addressTable, examResultTable } from '../../../src/db/schema.mts';
import { type StudentCreate } from '../../../src/student/service/student-create.mts';
import { createClient, restURL } from '../client.mts';
import { db, disconnectDB } from '../../../src/config/db.mts';
import { eq } from 'drizzle-orm';

const admin = createClient(restURL, inject('adminToken'));

describe('DELETE /rest/:id', () => {
    afterAll(disconnectDB);

    test('deletes the student, address and exam results', async () => {
        // given
        const student: StudentCreate = {
            matriculation_number: '456789',
            first_name: 'Eva',
            last_name: 'Beispiel',
            date_of_birth: '2005-04-15',
            email: 'delete.student@example.com',
            study_program: 'DATA_SCIENCE',
            enrollment_date: '2025-10-01',
            address: {
                street: 'Musterstraße',
                house_number: '2',
                postal_code: '76133',
                city: 'Karlsruhe',
            },
            exam_results: [{ module: 'Statistik', grade: 1.7, ects: 5, exam_date: '2026-02-10' }],
        };
        const created = await admin.post('', student);
        expect(created.status).toBe(201);
        const location = String(created.headers['location']);
        const id = Number(new URL(location).pathname.split('/').at(-1));
        const address = eq(addressTable.studentId, id);
        const exams = eq(examResultTable.studentId, id);
        expect(await db.$count(addressTable, address)).toBe(1);
        expect(await db.$count(examResultTable, exams)).toBe(1);

        // when
        const { status } = await admin.delete(location);

        // then
        expect(status).toBe(204);
        expect((await admin.get(location)).status).toBe(404);
        expect(await db.$count(addressTable, address)).toBe(0);
        expect(await db.$count(examResultTable, exams)).toBe(0);
        expect((await admin.delete(location)).status).toBe(204);
    });

    test('returns 204 for an unknown ID', async () => {
        expect((await admin.delete('/999999')).status).toBe(204);
    });

    test('returns 401 without a token', async () => {
        expect((await createClient(restURL).delete('/1')).status).toBe(401);
    });

    test('returns 403 for a student account', async () => {
        const student = createClient(restURL, inject('studentToken'));
        expect((await student.delete('/1')).status).toBe(403);
    });
});
