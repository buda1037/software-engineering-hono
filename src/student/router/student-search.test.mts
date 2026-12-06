// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, test, vi } from 'vitest';
import { app } from '../../app.mts';
import { PgDialect } from 'drizzle-orm/pg-core';

vi.mock(
    '../../security/roles-required.mts',
    () => import('../../../test/mocks/roles-required.mts'),
);

const { count, findMany } = vi.hoisted(() => ({ count: vi.fn(), findMany: vi.fn() }));

vi.mock('../../config/db.mts', () => ({
    db: { $count: count, query: { studentTable: { findMany } } },
}));

describe('GET /rest student search', () => {
    test.each([
        ['last_name=MUSTERMANN', '%MUSTERMANN%', 1],
        ['email=erika.musterfrau%40example.com', 'erika.musterfrau@example.com', 2],
        ['study_program=DATA_SCIENCE', 'DATA_SCIENCE', 2],
    ])('filters by %s', async (query, parameter, id) => {
        // given
        count.mockResolvedValueOnce(1);
        findMany.mockResolvedValueOnce([{ id, address: null, examResults: [] }]);

        // when
        const response = await app.request(`/rest?${query}`);

        // then
        expect(response.status).toBe(200);
        const where = count.mock.lastCall?.[1];
        expect(new PgDialect().sqlToQuery(where).params).toEqual([parameter]);
        await expect(response.json()).resolves.toMatchObject({
            content: [{ id }],
            page: { size: 5, number: 0, totalElements: 1, totalPages: 1 },
        });
    });

    test('returns the second page and totals for the full result', async () => {
        // given
        count.mockResolvedValueOnce(2);
        findMany.mockResolvedValueOnce([{ id: 2, address: null, examResults: [] }]);

        // when
        const response = await app.request('/rest?last_name=Muster&page=2&size=1');

        // then
        expect(response.status).toBe(200);
        expect(findMany).toHaveBeenLastCalledWith(
            expect.objectContaining({ limit: 1, offset: 1, orderBy: { id: 'asc' } }),
        );
        await expect(response.json()).resolves.toStrictEqual({
            content: [{ id: 2, address: null, exam_results: [] }],
            page: { size: 1, number: 1, totalElements: 2, totalPages: 2 },
        });
    });

    test.each([
        ['last_name=Unbekannt', 0],
        ['page=3&size=1', 2],
    ])('returns 404 for %s without loading a page', async (query, total) => {
        // given
        count.mockResolvedValueOnce(total);
        findMany.mockClear();

        // when
        const response = await app.request(`/rest?${query}`);

        // then
        expect(response.status).toBe(404);
        expect(findMany).not.toHaveBeenCalled();
    });

    test.each(['unknown=1', 'study_program=unknown', 'email=invalid', 'page=0', 'size=101'])(
        'returns 404 for invalid query %s',
        async (query) => {
            // given
            count.mockClear();

            // when
            const response = await app.request(`/rest?${query}`);

            // then
            expect(response.status).toBe(404);
            expect(count).not.toHaveBeenCalled();
        },
    );

    test('returns 406 when the client does not accept JSON', async () => {
        // given
        const headers = { Accept: 'text/html' };

        // when
        const response = await app.request('/rest', { headers });

        // then
        expect(response.status).toBe(406);
    });
});
