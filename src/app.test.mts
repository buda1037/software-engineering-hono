// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, test } from 'vitest';
import { app } from './app.mts';

describe('Hono app', () => {
    test('GET / returns Hello World', async () => {
        const response = await app.request('/');

        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toStrictEqual({ msg: 'Hello World' });
    });
});
