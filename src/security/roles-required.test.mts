// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { beforeEach, describe, expect, test, vi } from 'vitest';
import { HTTPException } from 'hono/http-exception';
import { Hono } from 'hono';
import { rolesRequired } from './roles-required.mts';

const { verifyToken } = vi.hoisted(() => ({ verifyToken: vi.fn() }));

vi.mock('./verify-token.mts', () => ({ verifyToken }));

const app = new Hono().get('/', rolesRequired('admin'), (c) => c.json(c.get('user')));

const request = (authorization?: string) =>
    app.request(
        '/',
        authorization === undefined ? {} : { headers: { Authorization: authorization } },
    );

const withRoles = (roles: string[], client = 'hono-client') => ({
    preferred_username: 'admin',
    resource_access: { [client]: { roles } },
});

describe('rolesRequired', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    test('lets a token with the role through and passes the user on', async () => {
        // given
        verifyToken.mockResolvedValueOnce(withRoles(['admin']));

        // when
        const response = await request('Bearer header.payload.signature');

        // then
        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toStrictEqual({
            username: 'admin',
            roles: ['admin'],
        });
        expect(verifyToken).toHaveBeenCalledWith('header.payload.signature');
    });

    test('accepts the scheme in any case', async () => {
        // given
        verifyToken.mockResolvedValueOnce(withRoles(['admin']));

        // when
        const response = await request('bearer header.payload.signature');

        // then
        expect(response.status).toBe(200);
    });

    test.each([
        ['no Authorization header', undefined],
        ['another scheme', 'Basic YWRtaW46cA=='],
        ['no token', 'Bearer '],
    ])('returns 401 for %s', async (_case, authorization) => {
        // when
        const response = await request(authorization);

        // then
        expect(response.status).toBe(401);
        expect(verifyToken).not.toHaveBeenCalled();
    });

    test.each([401, 503] as const)('passes status %i from the token check on', async (status) => {
        // given
        verifyToken.mockRejectedValueOnce(new HTTPException(status));

        // when
        const response = await request('Bearer header.payload.signature');

        // then
        expect(response.status).toBe(status);
    });

    test.each([
        ['another role', withRoles(['student'])],
        ['the role for another client', withRoles(['admin'], 'other-client')],
        ['no roles at all', { preferred_username: 'admin' }],
    ])('returns 403 for a token with %s', async (_case, payload) => {
        // given
        verifyToken.mockResolvedValueOnce(payload);

        // when
        const response = await request('Bearer header.payload.signature');

        // then
        expect(response.status).toBe(403);
    });
});
