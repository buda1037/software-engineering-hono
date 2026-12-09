// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { HTTPException } from 'hono/http-exception';
import { requestToken } from './keycloak-service.mts';

const fetchMock = vi.fn<typeof fetch>();

const expectStatus = async (status: number) => {
    const error: unknown = await requestToken('admin', 'wrong').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(HTTPException);
    expect(error).toHaveProperty('status', status);
};

describe('requestToken', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test('asks Keycloak for a token and returns its answer unchanged', async () => {
        // given
        const answer = { access_token: 'header.payload.signature', expires_in: 1800 };
        fetchMock.mockResolvedValueOnce(Response.json(answer));

        // when
        const token = await requestToken('admin', 'p');

        // then
        expect(token).toStrictEqual(answer);
        expect(fetchMock).toHaveBeenCalledWith(
            'https://localhost:8843/realms/hono/protocol/openid-connect/token',
            expect.objectContaining({ method: 'POST' }),
        );
    });

    test('returns 401 for a wrong username or password', async () => {
        // given
        fetchMock.mockResolvedValueOnce(Response.json({ error: 'invalid_grant' }, { status: 400 }));

        // when / then
        await expectStatus(401);
    });

    test('returns 503 when Keycloak cannot be reached', async () => {
        // given
        fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'));

        // when / then
        await expectStatus(503);
    });
});
