// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { HTTPException } from 'hono/http-exception';
import { requestToken } from './keycloak-service.mts';

const { logger } = vi.hoisted(() => ({
    logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

vi.mock('../logger/logger.mts', () => ({ getLogger: () => logger }));

const secret = 'test-client-secret';
const password = 'test-password';
const accessToken = 'header.payload.signature';
const fetchMock = vi.fn<typeof fetch>();

const keycloakAnswers = (status: number, body: unknown) => {
    fetchMock.mockResolvedValueOnce(Response.json(body, { status }));
};

const expectStatus = async (status: number) => {
    const error: unknown = await requestToken('admin', password).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(HTTPException);
    expect(error).toHaveProperty('status', status);
};

describe('requestToken', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        vi.stubGlobal('fetch', fetchMock);
        vi.stubEnv('CLIENT_SECRET', secret);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.unstubAllEnvs();
    });

    test('asks Keycloak for a token and returns its answer unchanged', async () => {
        // given
        const answer = { access_token: accessToken, expires_in: 1800, token_type: 'Bearer' };
        keycloakAnswers(200, answer);

        // when
        const token = await requestToken('admin', password);

        // then
        expect(token).toStrictEqual(answer);
        const [url, init] = fetchMock.mock.calls[0] ?? [];
        expect(url).toBe('https://localhost:8843/realms/hono/protocol/openid-connect/token');
        expect(init?.method).toBe('POST');
        const body = init?.body;
        expect(body).toBeInstanceOf(URLSearchParams);
        expect(body instanceof URLSearchParams && Object.fromEntries(body)).toStrictEqual({
            grant_type: 'password',
            client_id: 'hono-client',
            client_secret: secret,
            username: 'admin',
            password,
        });
    });

    test('returns 401 for a wrong username or password', async () => {
        // given
        keycloakAnswers(400, { error: 'invalid_grant' });

        // when / then
        await expectStatus(401);
    });

    test('returns 503 when Keycloak cannot be reached', async () => {
        // given
        fetchMock.mockRejectedValueOnce(
            new TypeError('fetch failed', {
                cause: Object.assign(new Error(), { code: 'ECONNREFUSED' }),
            }),
        );

        // when / then
        await expectStatus(503);
        expect(logger.warn).toHaveBeenCalledWith(
            { reason: 'ECONNREFUSED' },
            'Keycloak is not available',
        );
    });

    test('returns 503 when Keycloak fails', async () => {
        // given
        keycloakAnswers(503, { error: 'unavailable' });

        // when / then
        await expectStatus(503);
    });

    test('returns 503 when Keycloak sends no access token', async () => {
        // given
        keycloakAnswers(200, { expires_in: 1800 });

        // when / then
        await expectStatus(503);
    });

    test('returns 500 when Keycloak rejects the client secret', async () => {
        // given
        keycloakAnswers(401, { error: 'unauthorized_client' });

        // when / then
        await expectStatus(500);
        expect(logger.error).toHaveBeenCalledWith(
            { status: 401, keycloakError: 'unauthorized_client' },
            'Keycloak rejected the client',
        );
    });

    test('never logs the password, the client secret or a token', async () => {
        // given
        keycloakAnswers(200, { access_token: accessToken });
        keycloakAnswers(400, { error: 'invalid_grant', password, secret });
        keycloakAnswers(401, { error: 'unauthorized_client', access_token: accessToken });
        keycloakAnswers(500, { error: 'server_error', secret });
        fetchMock.mockRejectedValueOnce(new TypeError(`fetch failed ${secret}`));

        // when
        for (let call = 0; call < 5; call++) {
            await requestToken('admin', password).catch(() => undefined);
        }

        // then
        const logged = JSON.stringify(Object.values(logger).flatMap((method) => method.mock.calls));
        expect(logged).not.toContain(password);
        expect(logged).not.toContain(secret);
        expect(logged).not.toContain(accessToken);
    });
});
