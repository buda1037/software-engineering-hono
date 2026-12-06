// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { type AxiosResponse, HttpStatusCode } from 'axios';
import { baseURL, createClient, restURL } from '../client.mts';
import { describe, expect, inject, test } from 'vitest';

const anonymous = createClient(restURL);
const student = createClient(restURL, inject('studentToken'));

describe('Roles', () => {
    test.concurrent('returns 401 without a token', async () => {
        // when
        const { headers, status } = await anonymous.get('/1');

        // then
        expect(status).toBe(HttpStatusCode.Unauthorized);
        expect(headers['www-authenticate']).toBe('Bearer');
        expect(headers['content-type']).toMatch(/problem\+json/u);
    });

    test.concurrent('returns 401 for an invalid token', async () => {
        // when
        const { status } = await createClient(restURL, 'invalid').get('/1');

        // then
        expect(status).toBe(HttpStatusCode.Unauthorized);
    });

    test.concurrent('lets a student read their own data', async () => {
        // when
        const { data, status }: AxiosResponse<{ username: string }> = await student.get('/1');

        // then
        expect(status).toBe(HttpStatusCode.Ok);
        expect(data.username).toBe('mamu1011');
    });

    test.concurrent.each(['2', '999'])('returns 403 when a student reads ID %s', async (id) => {
        // when
        const { status } = await student.get(`/${id}`);

        // then
        expect(status).toBe(HttpStatusCode.Forbidden);
    });

    test.concurrent('returns 403 when a student searches', async () => {
        // when
        const { status } = await student.get('', { params: { last_name: 'Muster' } });

        // then
        expect(status).toBe(HttpStatusCode.Forbidden);
    });

    test.concurrent('returns 403 when a student creates a student', async () => {
        // when
        const { status } = await student.post('', { last_name: 'Neu' });

        // then
        expect(status).toBe(HttpStatusCode.Forbidden);
    });

    test.concurrent('returns 403 when a student reloads the database', async () => {
        // when
        const { status } = await createClient(baseURL, inject('studentToken')).query(
            '/dev/db_populate',
        );

        // then
        expect(status).toBe(HttpStatusCode.Forbidden);
    });
});
