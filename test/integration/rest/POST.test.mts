// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { type AxiosResponse, HttpStatusCode } from 'axios';
import { createClient, restURL } from '../client.mts';
import { describe, expect, inject, test } from 'vitest';
import { type ProblemDetails } from '../../../src/problem-details.mts';
import { type StudentCreate } from '../../../src/student/service/student-create.mts';

const client = createClient(restURL, inject('adminToken'));

const newStudent: StudentCreate = {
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
    exam_results: [{ module: 'Statistik', grade: 1.7, ects: 5, exam_date: '2026-02-10' }],
};

describe('POST /rest', () => {
    test('creates a student that can be read under the Location URL', async () => {
        // when
        const { headers, status } = await client.post('', newStudent);

        // then
        expect(status).toBe(HttpStatusCode.Created);
        const location = String(headers['location']);
        expect(location).toMatch(/\/rest\/\d+$/u);
        expect(location.startsWith(`${restURL}/`)).toBe(true);

        // Only the real database shows that everything was saved.
        const { data, status: readStatus } = await client.get(location);
        expect(readStatus).toBe(HttpStatusCode.Ok);
        expect(data).toMatchObject(newStudent);
    });

    test('rejects invalid data with 422 and the invalid fields', async () => {
        // given
        const invalidStudent = {
            ...newStudent,
            matriculation_number: '12',
            email: 'no-email',
            exam_results: [{ module: 'Statistik', grade: 6, ects: 5, exam_date: '2026-02-10' }],
        };

        // when
        const { data, headers, status }: AxiosResponse<ProblemDetails> = await client.post(
            '',
            invalidStudent,
        );

        // then
        expect(status).toBe(HttpStatusCode.UnprocessableContent);
        expect(headers['content-type']).toMatch(/problem\+json/u);
        expect(data.errors).toStrictEqual(
            expect.arrayContaining([
                expect.objectContaining({ path: ['matriculation_number'] }),
                expect.objectContaining({ path: ['email'] }),
                expect.objectContaining({ path: ['exam_results', 0, 'grade'] }),
            ]),
        );
        expect(data.errors).toHaveLength(3);
    });

    test('rejects a matriculation number that already exists with 422', async () => {
        // given
        const student = {
            ...newStudent,
            matriculation_number: '123456',
            username: 'neue1234',
            email: 'neu@example.com',
        };

        // when
        const { data, status }: AxiosResponse<ProblemDetails> = await client.post('', student);

        // then
        expect(status).toBe(HttpStatusCode.UnprocessableContent);
        expect(data.detail).toBe('The matriculation_number already exists.');
    });

    test('rejects invalid JSON with 400', async () => {
        // when
        const { status } = await client.post('', '{"first_name":', {
            headers: { 'Content-Type': 'application/json' },
            // Send the text as it is. axios would turn it into a valid JSON string.
            transformRequest: (data: unknown) => data,
        });

        // then
        expect(status).toBe(HttpStatusCode.BadRequest);
    });
});
