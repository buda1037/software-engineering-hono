// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { type AxiosResponse, HttpStatusCode } from 'axios';
import { describe, expect, inject, test } from 'vitest';
import { createClient, restURL } from '../client.mts';
import { type toStudentDto } from '../../../src/student/service/student-dto.mts';

type Student = ReturnType<typeof toStudentDto>;

const client = createClient(restURL, inject('adminToken'));

describe('GET /rest/:id', () => {
    test.concurrent('finds a student with address and exam results over HTTP/2', async () => {
        // when
        const { data, headers, request, status }: AxiosResponse<Student> = await client.get('/1');

        // then
        expect(status).toBe(HttpStatusCode.Ok);
        expect(headers['content-type']).toMatch(/json/u);
        expect(request.constructor.name).toBe('ClientHttp2Stream');
        expect(data).toMatchObject({
            id: 1,
            matriculation_number: '123456',
            last_name: 'Mustermann',
            address: { postal_code: '76133', city: 'Karlsruhe' },
        });
        expect(data.exam_results.map(({ grade }) => grade).toSorted((a, b) => a - b)).toStrictEqual(
            [1.3, 2],
        );
    });

    test.concurrent.each(['999', 'abc', '0'])('returns 404 for ID %s', async (id) => {
        // when
        const { headers, status } = await client.get(`/${id}`);

        // then
        expect(status).toBe(HttpStatusCode.NotFound);
        expect(headers['content-type']).toMatch(/problem\+json/u);
    });

    test.concurrent('returns 406 when the client does not accept JSON', async () => {
        // when
        const { status } = await client.get('/1', { headers: { Accept: 'text/html' } });

        // then
        expect(status).toBe(HttpStatusCode.NotAcceptable);
    });
});
