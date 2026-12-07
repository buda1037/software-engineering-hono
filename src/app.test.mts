// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, test, vi } from 'vitest';
import { app } from './app.mts';
import { gunzipSync } from 'node:zlib';

vi.mock('./security/roles-required.mts', () => import('../test/mocks/roles-required.mts'));

const { findFirst } = vi.hoisted(() => ({ findFirst: vi.fn() }));

vi.mock('./config/db.mts', () => ({
    db: {
        $count: vi.fn().mockResolvedValue(1),
        query: {
            studentTable: {
                findFirst,
                findMany: vi
                    .fn()
                    .mockResolvedValue([
                        { id: 1, firstName: 'Max', address: null, examResults: [] },
                    ]),
            },
        },
    },
}));

const expectedPage = {
    content: [{ id: 1, first_name: 'Max', address: null, exam_results: [] }],
    page: { size: 5, number: 0, totalElements: 1, totalPages: 1 },
};

describe('Hono app', () => {
    test('GET /rest returns students from the service', async () => {
        // given
        const path = '/rest';

        // when
        const response = await app.request(path);

        // then
        expect(response.status).toBe(200);
        expect(response.headers.has('Content-Encoding')).toBe(false);
        await expect(response.json()).resolves.toStrictEqual(expectedPage);
    });

    test('GET /rest returns gzip when the client accepts it', async () => {
        // given
        const headers = { 'Accept-Encoding': 'gzip' };

        // when
        const response = await app.request('/rest', { headers });

        // then
        expect(response.status).toBe(200);
        expect(response.headers.get('Content-Encoding')).toBe('gzip');

        const body = await response.arrayBuffer();
        expect(gunzipSync(new Uint8Array(body)).toString()).toBe(JSON.stringify(expectedPage));
    });
});

// Security headers and CORS are applied before the routes.
describe('Security headers and CORS', () => {
    test('GET /rest includes the security headers', async () => {
        // given
        const path = '/rest';

        // when
        const response = await app.request(path);

        // then
        expect(response.headers.get('Strict-Transport-Security')).toMatch(/^max-age=\d+/u);
        expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
        expect(response.headers.has('Content-Security-Policy')).toBe(false);
        expect(response.headers.has('X-XSS-Protection')).toBe(false);
    });

    test('allows requests from the configured frontend origin', async () => {
        // given
        const origin = 'https://localhost:4200';

        // when
        const response = await app.request('/rest', {
            method: 'OPTIONS',
            headers: {
                Origin: origin,
                'Access-Control-Request-Method': 'GET',
                'Access-Control-Request-Headers': 'Authorization',
            },
        });

        // then
        expect(response.status).toBe(204);
        expect(response.headers.get('Access-Control-Allow-Origin')).toBe(origin);
        expect(response.headers.get('Access-Control-Allow-Methods')).toBe(
            'GET,HEAD,POST,PUT,DELETE',
        );
        expect(response.headers.get('Access-Control-Allow-Headers')?.split(',')).toEqual([
            'Origin',
            'Accept',
            'Content-Type',
            'Authorization',
            'Allow',
            'Content-Length',
            'Date',
            'If-Match',
            'If-None-Match',
            'sec-fetch-mode',
            'sec-fetch-site',
            'sec-fetch-dest',
        ]);
        expect(response.headers.get('Access-Control-Max-Age')).toBe('86400');
        expect(response.headers.get('Access-Control-Expose-Headers')?.split(',')).toContain('ETag');
    });

    test('omits CORS permission for an origin outside the list', async () => {
        // given
        const origin = 'https://example.com';

        // when
        const response = await app.request('/rest', {
            method: 'OPTIONS',
            headers: { Origin: origin, 'Access-Control-Request-Method': 'GET' },
        });

        // then
        expect(response.headers.has('Access-Control-Allow-Origin')).toBe(false);
    });
});

describe('GET /rest/:id', () => {
    test('returns the student for a known ID', async () => {
        // given
        const path = '/rest/1';
        findFirst.mockResolvedValueOnce({
            id: 1,
            version: 3,
            firstName: 'Max',
            address: {
                street: 'Musterstraße',
                houseNumber: '1a',
                postalCode: '76133',
                city: 'Karlsruhe',
            },
            examResults: [{ module: 'Datenbanken', grade: 2, ects: 5, examDate: '2026-07-24' }],
        });

        // when
        const response = await app.request(path, { headers: { Accept: 'application/json' } });

        // then
        expect(response.status).toBe(200);
        expect(response.headers.get('Content-Type')).toContain('application/json');
        expect(response.headers.get('ETag')).toBe('"3"');
        await expect(response.json()).resolves.toMatchObject({
            id: 1,
            first_name: 'Max',
            address: { postal_code: '76133' },
            exam_results: [{ grade: 2 }],
        });
        expect(findFirst).toHaveBeenCalledWith({
            where: { id: 1 },
            with: { address: true, examResults: true },
        });
    });

    test('returns 304 without a body when If-None-Match matches', async () => {
        // given
        findFirst.mockResolvedValueOnce({ id: 1, version: 3, address: null, examResults: [] });

        // when
        const response = await app.request('/rest/1', { headers: { 'If-None-Match': '"3"' } });

        // then
        expect(response.status).toBe(304);
        expect(response.headers.get('ETag')).toBe('"3"');
        await expect(response.text()).resolves.toBe('');
    });

    test.each(['999', '1abc', '2147483648'])('returns 404 for ID %s', async (id) => {
        // given
        const path = `/rest/${id}`;

        // when
        const response = await app.request(path);

        // then
        expect(response.status).toBe(404);
    });

    test.each(['text/html', 'application/json;q=0, */*;q=1'])(
        'returns 406 for Accept: %s',
        async (accept) => {
            // given
            const headers = { Accept: accept };

            // when
            const response = await app.request('/rest/1', { headers });

            // then
            expect(response.status).toBe(406);
        },
    );
});
