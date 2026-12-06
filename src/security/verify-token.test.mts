// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { JWKSTimeout, type JOSEError } from 'jose/errors';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';
import type * as Jose from 'jose';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { HTTPException } from 'hono/http-exception';
import { config } from '../config.mts';
import { verifyToken } from './verify-token.mts';

const { keys, logger } = vi.hoisted(() => ({
    keys: vi.fn(),
    logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}));

// Keycloak's public keys come from a local key set instead.
vi.mock('jose', async (importOriginal) => ({
    ...(await importOriginal<typeof Jose>()),
    createRemoteJWKSet: () => keys,
}));
vi.mock('../logger/logger.mts', () => ({ getLogger: () => logger }));

const { issuer, audience } = config.keycloak;
const kid = 'test-key';
const { privateKey, publicKey } = await generateKeyPair('RS256');
const otherKeys = await generateKeyPair('RS256');
const localKeys = createLocalJWKSet({
    keys: [{ ...(await exportJWK(publicKey)), kid, alg: 'RS256' }],
});
const nowInSeconds = () => Math.floor(Date.now() / 1000);

type TokenOptions = {
    claims?: Record<string, unknown>;
    tokenIssuer?: string;
    tokenAudience?: string;
    expires?: number | null;
};

const createToken = async ({
    claims = { typ: 'Bearer' },
    tokenIssuer = issuer,
    tokenAudience = audience,
    expires = nowInSeconds() + 300,
}: TokenOptions = {}) => {
    const jwt = new SignJWT(claims)
        .setProtectedHeader({ alg: 'RS256', kid })
        .setIssuer(tokenIssuer)
        .setAudience(tokenAudience)
        .setIssuedAt();
    if (expires !== null) {
        jwt.setExpirationTime(expires);
    }

    return jwt.sign(privateKey);
};

const expectStatus = async (token: string, status: number) => {
    const error: unknown = await verifyToken(token).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(HTTPException);
    expect(error).toHaveProperty('status', status);
};

describe('verifyToken', () => {
    beforeEach(() => {
        vi.resetAllMocks();
        keys.mockImplementation(localKeys);
    });

    test('returns the claims of a valid access token', async () => {
        // given
        const token = await createToken({ claims: { typ: 'Bearer', preferred_username: 'admin' } });

        // when
        const payload = await verifyToken(token);

        // then
        expect(payload).toMatchObject({ iss: issuer, aud: audience, preferred_username: 'admin' });
    });

    test.each<[string, () => Promise<string>]>([
        [
            'a token signed with another key',
            () =>
                new SignJWT({ typ: 'Bearer' })
                    .setProtectedHeader({ alg: 'RS256', kid })
                    .setIssuer(issuer)
                    .setAudience(audience)
                    .setExpirationTime('5m')
                    .sign(otherKeys.privateKey),
        ],
        [
            'another issuer',
            () => createToken({ tokenIssuer: 'https://localhost:8843/realms/other' }),
        ],
        ['another audience', () => createToken({ tokenAudience: 'account' })],
        ['an expired token', () => createToken({ expires: nowInSeconds() - 60 })],
        ['a token without expiry', () => createToken({ expires: null })],
        ['an ID token', () => createToken({ claims: { typ: 'ID' } })],
        [
            'a token signed with HS256',
            () =>
                new SignJWT({ typ: 'Bearer' })
                    .setProtectedHeader({ alg: 'HS256' })
                    .setIssuer(issuer)
                    .setAudience(audience)
                    .setExpirationTime('5m')
                    .sign(new TextEncoder().encode('a-shared-secret-of-at-least-32-bytes')),
        ],
        ['no token at all', () => Promise.resolve('not-a-token')],
    ])('returns 401 for %s', async (_case, token) => {
        await expectStatus(await token(), 401);
    });

    test.each<[string, Error | JOSEError]>([
        ['cannot be reached', new TypeError('fetch failed')],
        ['does not answer in time', new JWKSTimeout()],
    ])('returns 503 when Keycloak %s', async (_case, error) => {
        // given
        keys.mockRejectedValueOnce(error);

        // when / then
        await expectStatus(await createToken(), 503);
        expect(logger.warn).toHaveBeenCalledOnce();
    });
});
