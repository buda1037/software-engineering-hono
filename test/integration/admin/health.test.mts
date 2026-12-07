// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { baseURL, createClient } from '../client.mts';
import { describe, expect, test } from 'vitest';

// Docker and similar tools send no token.
const client = createClient(`${baseURL}/health`);

describe('Health', () => {
    test.each(['liveness', 'readiness'])('GET /health/%s returns up', async (path) => {
        // when
        const { status, headers, data } = await client.get(path);

        // then
        expect(status).toBe(200);
        expect(headers['content-type']).toMatch(/^application\/json/u);
        expect(data).toStrictEqual({ status: 'up' });
    });
});
