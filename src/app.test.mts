// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { expect, test } from 'vitest';
import { app } from './app.mts';

test('GET / returns Hello World', async () => {
    const response = await app.request('/');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ msg: 'Hello World' });
});
