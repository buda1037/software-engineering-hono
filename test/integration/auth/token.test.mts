// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { type AxiosResponse, HttpStatusCode } from 'axios';
import { baseURL, createClient } from '../client.mts';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { getCACertificates, setDefaultCACertificates } from 'node:tls';
import { config } from '../../../src/config.mts';
import { readFileSync } from 'node:fs';
import { verifyToken } from '../../../src/security/verify-token.mts';

// The tests check tokens themselves and must not write to the server's log file.
vi.mock('../../../src/logger/logger.mts', () => ({
    getLogger: () => ({ debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() }),
}));

type Token = {
    access_token: string;
    expires_in: number;
    refresh_token: string;
    refresh_expires_in: number;
};

const client = createClient(`${baseURL}/auth`);
const password = readFileSync('extras/compose/keycloak/.local/test-password.txt', 'utf8').trim();

describe('QUERY /auth/token', () => {
    beforeAll(() => {
        // verifyToken loads Keycloak's keys, so trust Keycloak's certificate.
        setDefaultCACertificates([
            ...getCACertificates('default'),
            readFileSync(config.keycloak.cert, 'utf8'),
        ]);
    });

    test.concurrent.each([
        ['admin', 'admin'],
        ['mamu1011', 'student'],
    ])('returns a valid token for %s with the role %s', async (username, role) => {
        // when
        const { data, headers, status }: AxiosResponse<Token> = await client.query('/token', {
            username,
            password,
        });

        // then
        expect(status).toBe(HttpStatusCode.Ok);
        expect(headers['content-type']).toMatch(/json/u);
        // Keycloak counts from the current second, so it may report one second less.
        expect(data.expires_in).toBeGreaterThanOrEqual(1799);
        expect(data.expires_in).toBeLessThanOrEqual(1800);
        expect(data.refresh_expires_in).toBeGreaterThanOrEqual(3599);
        expect(data.refresh_expires_in).toBeLessThanOrEqual(3600);
        expect(data.refresh_token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/u);

        const payload = await verifyToken(data.access_token);
        expect(payload).toMatchObject({
            preferred_username: username,
            resource_access: { 'hono-client': { roles: [role] } },
        });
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
