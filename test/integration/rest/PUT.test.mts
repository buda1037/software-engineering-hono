// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { beforeAll, describe, expect, inject, test } from 'vitest';
import {
    type StudentCreate,
    type StudentUpdate,
} from '../../../src/student/service/student-create.mts';
import { createClient, restURL } from '../client.mts';

const client = createClient(restURL, inject('adminToken'));

const student: StudentCreate = {
    matriculation_number: '345678',
    first_name: 'Eva',
    last_name: 'Beispiel',
    date_of_birth: '2005-04-15',
    email: 'eva.beispiel@example.com',
    study_program: 'DATA_SCIENCE',
    enrollment_date: '2025-10-01',
    address: { street: 'Musterstraße', house_number: '2', postal_code: '76133', city: 'Karlsruhe' },
    exam_results: [{ module: 'Statistik', grade: 1.7, ects: 5, exam_date: '2026-02-10' }],
};

const { address, exam_results: examResults, ...data } = student;
const updatedStudent: StudentUpdate = { ...data, first_name: 'Anna' };
let location: string;
const firstVersion = '"0"';
const firstVersionHeaders = { 'If-Match': firstVersion };

describe('PUT /rest/:id', () => {
    beforeAll(async () => {
        const { headers, status } = await client.post('', student);
        expect(status).toBe(201);
        location = String(headers['location']);
        expect(location).toMatch(/\/rest\/\d+$/u);
    });

    test('only allows admins', async () => {
        const studentClient = createClient(restURL, inject('studentToken'));

        const { status } = await studentClient.put(location, updatedStudent, {
            headers: firstVersionHeaders,
        });

        expect(status).toBe(403);
    });

    test('requires If-Match', async () => {
        const { status } = await client.put(location, updatedStudent);

        expect(status).toBe(428);
    });

    test.each(['"99"', '0'])('rejects If-Match %s', async (version) => {
        const { status } = await client.put(location, updatedStudent, {
            headers: { 'If-Match': version },
        });

        expect(status).toBe(412);
    });

    test('returns 404 for an unknown student', async () => {
        const { status } = await client.put('/999999', updatedStudent, {
            headers: firstVersionHeaders,
        });

        expect(status).toBe(404);
    });

    test.each([
        ['an invalid email', { email: 'invalid' }],
        ['an address in the update', { address }],
        ['exam results in the update', { exam_results: examResults }],
        ['a duplicate email', { email: 'max.mustermann@example.com' }],
    ] as const)('returns 422 for %s', async (_case, change) => {
        // when
        const { status } = await client.put(
            location,
            { ...updatedStudent, ...change },
            {
                headers: firstVersionHeaders,
            },
        );

        // then
        expect(status).toBe(422);
    });

    test('updates only once when two requests have the same version', async () => {
        // given
        const original = await client.get(location);
        const etag = String(original.headers['etag']);
        expect(etag).toBe(firstVersion);
        const headers = { 'If-Match': etag };

        // when
        const results = await Promise.all([
            client.put(location, updatedStudent, { headers }),
            client.put(location, { ...updatedStudent, first_name: 'Mia' }, { headers }),
        ]);

        // then
        const statuses = results.map(({ status }) => status);
        expect(statuses).toContain(204);
        expect(statuses).toContain(412);
        const winner = results.find(({ status }) => status === 204);
        expect(winner?.headers['etag']).toBe('"1"');

        const current = await client.get(location, { headers: { 'If-None-Match': firstVersion } });
        expect(current.status).toBe(200);
        expect(current.headers['etag']).toBe('"1"');
        expect(current.data).toMatchObject({
            first_name: results[0]?.status === 204 ? 'Anna' : 'Mia',
            address,
            exam_results: examResults,
        });

        const cached = await client.get(location, { headers: { 'If-None-Match': '"1"' } });
        expect(cached.status).toBe(304);
        expect(cached.headers['etag']).toBe('"1"');
        expect(cached.data).toBe('');
    });
});
