// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { describe, expect, test } from 'vitest';
import { app } from './app.mts';
import { gunzipSync } from 'node:zlib';

describe('Hono app', () => {
    test('GET / returns Hello World', async () => {
        // given
        const path = '/';

        // when
        const response = await app.request(path);

        // then
        expect(response.status).toBe(200);
        expect(response.headers.has('Content-Encoding')).toBe(false);
        await expect(response.json()).resolves.toStrictEqual({ msg: 'Hello World' });
    });

    test('GET / returns gzip when the client accepts it', async () => {
        // given
        const headers = { 'Accept-Encoding': 'gzip' };

        // when
        const response = await app.request('/', { headers });

        // then
        expect(response.status).toBe(200);
        expect(response.headers.get('Content-Encoding')).toBe('gzip');

        const body = await response.arrayBuffer();
        expect(gunzipSync(new Uint8Array(body)).toString()).toBe('{"msg":"Hello World"}');
    });
});
