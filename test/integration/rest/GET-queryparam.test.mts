// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { type AxiosResponse, HttpStatusCode } from 'axios';
import { describe, expect, inject, test } from 'vitest';
import { createClient, restURL } from '../client.mts';
import { type createPage } from '../../../src/student/router/page.mts';
import { type toStudentDto } from '../../../src/student/service/student-dto.mts';

const client = createClient(restURL, inject('adminToken'));

type Page = ReturnType<typeof createPage<ReturnType<typeof toStudentDto>>>;

const search = async (params: Record<string, string>): Promise<AxiosResponse<Page>> =>
    client.get('', { params });

describe('GET /rest', () => {
    test.concurrent('returns the first page with 5 students at most', async () => {
        // when
        const { data, headers, status } = await search({});

        // then
        expect(status).toBe(HttpStatusCode.Ok);
        expect(headers['content-type']).toMatch(/json/u);
        expect(data.content.length).toBeGreaterThan(0);
        expect(data.content.length).toBeLessThanOrEqual(5);
        expect(data.page).toMatchObject({ number: 0, size: 5 });
    });

    test.concurrent.each(['muster', 'MUSTER', 'frau'])(
        'finds last names that contain %s',
        async (lastName) => {
            // when
            const { data, status } = await search({ last_name: lastName });

            // then
            expect(status).toBe(HttpStatusCode.Ok);
            expect(data.content.length).toBeGreaterThan(0);
            for (const student of data.content) {
                expect(student.last_name.toLowerCase()).toContain(lastName.toLowerCase());
            }
        },
    );

    test.concurrent('finds the student with an email', async () => {
        // when
        const { data, status } = await search({ email: 'erika.musterfrau@example.com' });

        // then
        expect(status).toBe(HttpStatusCode.Ok);
        expect(data.content.map(({ id }) => id)).toStrictEqual([2]);
    });

    test.concurrent('finds the students in a study program', async () => {
        // when
        const { data, status } = await search({ study_program: 'WIRTSCHAFTSINFORMATIK' });

        // then
        expect(status).toBe(HttpStatusCode.Ok);
        expect(data.content.length).toBeGreaterThan(0);
        for (const student of data.content) {
            expect(student.study_program).toBe('WIRTSCHAFTSINFORMATIK');
        }
    });

    test.concurrent('returns the second page with one student', async () => {
        // when
        const { data, status } = await search({ last_name: 'muster', page: '2', size: '1' });

        // then
        expect(status).toBe(HttpStatusCode.Ok);
        expect(data.content.map(({ id }) => id)).toStrictEqual([2]);
        expect(data.page).toStrictEqual({ size: 1, number: 1, totalElements: 2, totalPages: 2 });
    });

    test.concurrent.each([
        { last_name: 'xyz' },
        { email: 'nobody@example.com' },
        { last_name: 'muster', page: '3', size: '1' },
    ])('returns 404 without results for %o', async (params) => {
        // when
        const { status } = await search(params);

        // then
        expect(status).toBe(HttpStatusCode.NotFound);
    });

    test.concurrent.each([
        { unknown: 'x' },
        { study_program: 'MEDIZIN' },
        { email: 'no-email' },
        { size: '0' },
    ])('returns 404 for invalid parameters %o', async (params) => {
        // when
        const { status } = await search(params);

        // then
        expect(status).toBe(HttpStatusCode.NotFound);
    });
});
