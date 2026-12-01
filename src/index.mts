// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { serve } from '@hono/node-server';
import { existsSync, readFileSync } from 'node:fs';
import { createSecureServer } from 'node:http2';
import { app } from './app.mts';

const key = new URL('../.tls/key.pem', import.meta.url);
const cert = new URL('../.tls/certificate.crt', import.meta.url);

if (!existsSync(key) || !existsSync(cert)) {
    throw new Error('Missing local TLS files. Run pnpm run tls:generate first.');
}

serve(
    {
        fetch: app.fetch,
        createServer: createSecureServer,
        serverOptions: {
            key: readFileSync(key),
            cert: readFileSync(cert),
            minVersion: 'TLSv1.3',
        },
    },
    (info) => {
        console.log(`Server running at https://localhost:${info.port}`);
    },
);
