// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { serve } from '@hono/node-server';
import { existsSync, readFileSync } from 'node:fs';
import { createSecureServer } from 'node:http2';
import { app } from './app.mts';

import { loadConfig } from './config.mts';
const { port, allowHTTP1, key, cert } = loadConfig();

if (!existsSync(key) || !existsSync(cert)) {
    throw new Error('Missing local TLS files. Run pnpm run tls:generate first.');
}

serve(
    {
        fetch: app.fetch,
        port,
        createServer: createSecureServer,
        serverOptions: {
            key: readFileSync(key),
            cert: readFileSync(cert),
            minVersion: 'TLSv1.3',
            allowHTTP1,
        },
    },
    (info) => {
        console.log(`Server running at https://localhost:${info.port}`);
    },
);
