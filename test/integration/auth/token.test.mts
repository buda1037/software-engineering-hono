// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { type AxiosResponse, HttpStatusCode } from 'axios';
import { baseURL, createClient } from '../client.mts';
import { describe, expect, test } from 'vitest';
import { testPassword as password } from '../token.mts';

const client = createClient(`${baseURL}/auth`);

describe('QUERY /auth/token', () => {
    test.concurrent.each(['admin', 'mamu1011'])('returns a token for %s', async (username) => {
        // when
        const { data, headers, status }: AxiosResponse<{ access_token: string }> =
            await client.query('/token', { username, password });

        // then
        expect(status).toBe(HttpStatusCode.Ok);
        expect(headers['content-type']).toMatch(/json/u);
        expect(data.access_token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/u);
    });

    test.concurrent.each([
        ['a wrong password', { username: 'admin', password: 'wrong' }],
        ['an unknown user', { username: 'unknown', password }],
        ['an empty body', ''],
    ])('returns 401 for %s', async (_case, body) => {
        // when
        const { headers, status } = await client.query('/token', body);

        // then
        expect(status).toBe(HttpStatusCode.Unauthorized);
        expect(headers['content-type']).toMatch(/problem\+json/u);
    });
});
