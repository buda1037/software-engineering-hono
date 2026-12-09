// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, test, vi } from 'vitest';
import { app } from './app.mts';
import { corsOptions } from './config/cors-options.mts';

// The routes import the database, but these tests never reach it.
vi.mock('./config/db.mts', () => ({ db: {} }));

describe('Hono app', () => {
    test('returns gzip when the client accepts it', async () => {
        // when
        const response = await app.request('/health/liveness', {
            headers: { 'Accept-Encoding': 'gzip' },
        });

        // then
        expect(response.status).toBe(200);
        expect(response.headers.get('Content-Encoding')).toBe('gzip');
    });

    test('includes the security headers', async () => {
        // when
        const response = await app.request('/health/liveness');

        // then
        expect(response.headers.get('Strict-Transport-Security')).toMatch(/^max-age=\d+/u);
        expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    });

    test('allows requests from the configured frontend origin', async () => {
        // given
        const origin = 'https://localhost:4200';

        // when
        const response = await app.request('/rest', {
            method: 'OPTIONS',
            headers: { Origin: origin, 'Access-Control-Request-Method': 'GET' },
        });

        // then
        expect(response.status).toBe(204);
        expect(response.headers.get('Access-Control-Allow-Origin')).toBe(origin);
        expect(response.headers.get('Access-Control-Allow-Methods')?.split(',')).toEqual(
            corsOptions.allowMethods,
        );
    });

    test('omits CORS permission for an origin outside the list', async () => {
        // when
        const response = await app.request('/rest', {
            method: 'OPTIONS',
            headers: { Origin: 'https://example.com', 'Access-Control-Request-Method': 'GET' },
        });

        // then
        expect(response.headers.has('Access-Control-Allow-Origin')).toBe(false);
    });
});
