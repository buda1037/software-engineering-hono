// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, test } from 'vitest';
import { app } from '../../app.mts';

describe('GET /rest student search', () => {
    test.each([
        ['last_name=MUSTERMANN', 1],
        ['email=erika.musterfrau%40example.com', 2],
        ['study_program=DATA_SCIENCE', 2],
    ])('filters by %s', async (query, id) => {
        // given
        const path = `/rest?${query}`;

        // when
        const response = await app.request(path);

        // then
        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toMatchObject({
            content: [{ id }],
            page: { size: 5, number: 0, totalElements: 1, totalPages: 1 },
        });
    });

    test('returns the second page and totals for the full result', async () => {
        // given
        const path = '/rest?last_name=Muster&page=2&size=1';

        // when
        const response = await app.request(path);

        // then
        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toMatchObject({
            content: [{ id: 2 }],
            page: { size: 1, number: 1, totalElements: 2, totalPages: 2 },
        });
    });

    test.each([
        'last_name=Unbekannt',
        'unknown=1',
        'study_program=unknown',
        'email=invalid',
        'page=3&size=1',
        'page=0',
        'size=101',
    ])('returns 404 for %s', async (query) => {
        // given
        const path = `/rest?${query}`;

        // when
        const response = await app.request(path);

        // then
        expect(response.status).toBe(404);
    });

    test('returns 406 when the client does not accept JSON', async () => {
        // given
        const headers = { Accept: 'text/html' };

        // when
        const response = await app.request('/rest', { headers });

        // then
        expect(response.status).toBe(406);
    });
});
