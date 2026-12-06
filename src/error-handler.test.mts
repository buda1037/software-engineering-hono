// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, test, vi } from 'vitest';
import { app } from './app.mts';

vi.mock('./security/roles-required.mts', () => import('../test/mocks/roles-required.mts'));

const { findFirst, logger } = vi.hoisted(() => ({
    findFirst: vi.fn().mockResolvedValue(undefined),
    logger: { debug: vi.fn(), info: vi.fn(), error: vi.fn() },
}));

vi.mock('./config/db.mts', () => ({
    db: { query: { studentTable: { findFirst } } },
}));

vi.mock('./logger/logger.mts', () => ({ getLogger: () => logger }));

describe('Error handler', () => {
    test.each(['/unknown', '/rest/999'])('returns 404 problem details for %s', async (path) => {
        // when
        const response = await app.request(path);

        // then
        expect(response.status).toBe(404);
        expect(response.headers.get('Content-Type')).toBe('application/problem+json');
        await expect(response.json()).resolves.toStrictEqual({
            type: 'about:blank',
            title: 'Not Found',
            status: 404,
        });
    });

    test('returns 500 problem details without internal details', async () => {
        // given
        const error = new Error('password authentication failed for user "student"');
        findFirst.mockRejectedValueOnce(error);

        // when
        const response = await app.request('/rest/1');

        // then
        expect(response.status).toBe(500);
        expect(response.headers.get('Content-Type')).toBe('application/problem+json');
        await expect(response.json()).resolves.toStrictEqual({
            type: 'about:blank',
            title: 'Internal Server Error',
            status: 500,
        });
        expect(logger.error).toHaveBeenCalledWith({ err: error }, 'Unexpected error');
    });
});
