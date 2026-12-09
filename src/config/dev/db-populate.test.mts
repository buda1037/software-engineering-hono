// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { afterEach, expect, test, vi } from 'vitest';

afterEach(() => {
    vi.unstubAllEnvs();
});

test('never reloads the database in production', async () => {
    // given
    vi.stubEnv('NODE_ENV', 'production');
    vi.resetModules();

    // when
    const { canPopulate, populate } = await import('./db-populate.mts');

    // then
    expect(canPopulate).toBe(false);
    await expect(populate()).rejects.toThrow('cannot be reloaded in production');
});
