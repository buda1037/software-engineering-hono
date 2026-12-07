// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, test, vi } from 'vitest';
import { app } from '../../app.mts';

vi.mock(
    '../../security/roles-required.mts',
    () => import('../../../test/mocks/roles-required.mts'),
);

const { count, findMany } = vi.hoisted(() => ({ count: vi.fn(), findMany: vi.fn() }));

vi.mock('../../config/db.mts', () => ({
    db: { $count: count, query: { studentTable: { findMany } } },
}));

describe('GET /rest student search', () => {
    test('returns the second page and the total number of matches', async () => {
        // given
        count.mockResolvedValueOnce(2);
        findMany.mockResolvedValueOnce([{ id: 2, address: null, examResults: [] }]);

        // when
        const response = await app.request('/rest?last_name=Muster&page=2&size=1');

        // then
        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toMatchObject({
            content: [{ id: 2 }],
            page: { size: 1, number: 1, totalElements: 2, totalPages: 2 },
        });
    });

    test('rejects an invalid filter without querying the database', async () => {
        // given
        count.mockClear();

        // when
        const response = await app.request('/rest?email=invalid');

        // then
        expect(response.status).toBe(404);
        expect(count).not.toHaveBeenCalled();
    });

    test('returns 406 when the client does not accept JSON', async () => {
        // when
        const response = await app.request('/rest', { headers: { Accept: 'text/html' } });

        // then
        expect(response.status).toBe(406);
    });
});
