// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock(
    '../../security/roles-required.mts',
    () => import('../../../test/mocks/roles-required.mts'),
);

const { populate } = vi.hoisted(() => ({ populate: vi.fn() }));

const loadApp = async (canPopulate: boolean) => {
    vi.resetModules();
    vi.doMock('./db-populate.mts', () => ({ canPopulate, populate }));
    const { app } = await import('../../app.mts');
    return app;
};

describe('QUERY /dev/db_populate', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    test('reloads the database in development and test', async () => {
        // given
        const app = await loadApp(true);

        // when
        const response = await app.request('/dev/db_populate', { method: 'QUERY' });

        // then
        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toStrictEqual({ db_populate: 'ok' });
        expect(populate).toHaveBeenCalledOnce();
    });

    test('returns 500 when the reload fails', async () => {
        // given
        const app = await loadApp(true);
        populate.mockRejectedValueOnce(new Error('COPY failed'));

        // when
        const response = await app.request('/dev/db_populate', { method: 'QUERY' });

        // then
        expect(response.status).toBe(500);
        await expect(response.json()).resolves.toStrictEqual({
            type: 'about:blank',
            title: 'Internal Server Error',
            status: 500,
        });
    });

    test('does not exist in production', async () => {
        // given
        const app = await loadApp(false);

        // when
        const response = await app.request('/dev/db_populate', { method: 'QUERY' });

        // then
        expect(response.status).toBe(404);
        expect(populate).not.toHaveBeenCalled();
    });
});
