// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { baseURL, createClient } from '../client.mts';
import { describe, expect, test } from 'vitest';

// Prometheus sends no token.
const client = createClient(baseURL);

describe('Prometheus', () => {
    test('GET /prometheus returns the metrics', async () => {
        // when
        const { status, headers, data } = await client.get<string>('/prometheus', {
            responseType: 'text',
        });

        // then
        expect(status).toBe(200);
        expect(headers['content-type']).toMatch(/^text\/plain/u);
        expect(data).toContain('http_requests_total');
    });
});
