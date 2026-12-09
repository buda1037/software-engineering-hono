// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { expect, test, vi } from 'vitest';
import { app } from '../app.mts';

const { execute } = vi.hoisted(() => ({ execute: vi.fn() }));

vi.mock('../config/db.mts', () => ({ db: { execute } }));

// The integration tests cover the answers with a running database.
test('GET /health/readiness returns 503 when the database is not available', async () => {
    // given
    execute.mockRejectedValueOnce(new Error('connect ECONNREFUSED 127.0.0.1:5432'));

    // when
    const response = await app.request('/health/readiness');

    // then
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toStrictEqual({ status: 'down' });
});
