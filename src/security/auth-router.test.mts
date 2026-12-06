// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { beforeEach, describe, expect, test, vi } from 'vitest';
import { HTTPException } from 'hono/http-exception';
import { app } from '../app.mts';

const { requestToken } = vi.hoisted(() => ({ requestToken: vi.fn() }));

vi.mock('../config/db.mts', () => ({ db: {} }));
vi.mock('./keycloak-service.mts', () => ({ requestToken }));

const queryToken = (body: string) => app.request('/auth/token', { method: 'QUERY', body });

describe('QUERY /auth/token', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    test('returns the token for valid login data', async () => {
        // given
        const token = { access_token: 'header.payload.signature', expires_in: 1800 };
        requestToken.mockResolvedValueOnce(token);

        // when
        const response = await queryToken(JSON.stringify({ username: 'admin', password: 'p' }));

        // then
        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toStrictEqual(token);
        expect(requestToken).toHaveBeenCalledWith('admin', 'p');
    });

    test.each([
        ['invalid JSON', '{'],
        ['an empty body', ''],
        ['no password', JSON.stringify({ username: 'admin' })],
        ['an empty username', JSON.stringify({ username: '', password: 'p' })],
        ['a password that is no string', JSON.stringify({ username: 'admin', password: 1 })],
    ])('returns 401 for %s', async (_case, body) => {
        // when
        const response = await queryToken(body);

        // then
        expect(response.status).toBe(401);
        expect(response.headers.get('Content-Type')).toBe('application/problem+json');
        expect(requestToken).not.toHaveBeenCalled();
    });

    test.each([401, 500, 503] as const)(
        'passes status %i from the Keycloak service on',
        async (status) => {
            // given
            requestToken.mockRejectedValueOnce(new HTTPException(status));

            // when
            const response = await queryToken(JSON.stringify({ username: 'admin', password: 'p' }));

            // then
            expect(response.status).toBe(status);
            expect(response.headers.get('Content-Type')).toBe('application/problem+json');
        },
    );
});
