// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { existsSync, readFileSync } from 'node:fs';
import { canPopulate, populate } from './config/dev/db-populate.mts';
import { app } from './app.mts';
import { createSecureServer } from 'node:http2';
import { config } from './config.mts';
import { getLogger } from './logger/logger.mts';
import { serve } from '@hono/node-server';

const { port, allowHTTP1, key, cert } = config;
const logger = getLogger('server');

if (!existsSync(key) || !existsSync(cert)) {
    throw new Error('Missing local TLS files. Run pnpm run tls:generate first.');
}

// An error stops the server with exit code 1.
if (config.db.populate && canPopulate) {
    await populate();
    logger.warn('Database reloaded from the CSV files');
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
        logger.info(`Server running at https://localhost:${info.port}`);
    },
);
