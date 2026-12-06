// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { create } from 'axios';
import { config } from '../../src/config.mts';
import { readFileSync } from 'node:fs';

export const baseURL = `https://localhost:${config.port}`;
export const restURL = `${baseURL}/rest`;

// Trust the server's own certificate instead of turning off TLS checks.
const ca = readFileSync(config.cert);

// With a token, every request sends it as a bearer token.
export const createClient = (url: string, token?: string) =>
    create({
        baseURL: url,
        httpVersion: 2,
        http2Options: { ca },
        headers: token === undefined ? {} : { Authorization: `Bearer ${token}` },
        // Every status is a normal response, so the tests can check it.
        validateStatus: () => true,
    });
