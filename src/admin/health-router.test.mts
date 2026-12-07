// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { beforeEach, describe, expect, test, vi } from 'vitest';
import { app } from '../app.mts';

const { execute } = vi.hoisted(() => ({ execute: vi.fn() }));

vi.mock('../config/db.mts', () => ({ db: { execute } }));

describe('Health', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    test('GET /health/liveness returns 200 without a token', async () => {
        // when
        const response = await app.request('/health/liveness');

        // then
        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toStrictEqual({ status: 'up' });
        expect(execute).not.toHaveBeenCalled();
    });

    test('GET /health/readiness returns 200 when the database answers', async () => {
        // given
        execute.mockResolvedValueOnce([]);

        // when
        const response = await app.request('/health/readiness');

        // then
        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toStrictEqual({ status: 'up' });
        expect(execute).toHaveBeenCalledOnce();
    });

    test('GET /health/readiness returns 503 when the database is not available', async () => {
        // given
        execute.mockRejectedValueOnce(new Error('connect ECONNREFUSED 127.0.0.1:5432'));

        // when
        const response = await app.request('/health/readiness');

        // then
        expect(response.status).toBe(503);
        await expect(response.json()).resolves.toStrictEqual({ status: 'down' });
    });
});
