// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { existsSync, readFileSync } from 'node:fs';
import { getCACertificates, setDefaultCACertificates } from 'node:tls';
import { canPopulate, populate } from './config/dev/db-populate.mts';
import { app } from './app.mts';
import { createSecureServer } from 'node:http2';
import { config } from './config.mts';
// Stops the server at startup if DB_PASSWORD or the database certificate is missing.
import { disconnectDB } from './config/db.mts';
import { getLogger } from './logger/logger.mts';
import process from 'node:process';
import { serve } from '@hono/node-server';
import { setTimeout } from 'node:timers/promises';

const { port, allowHTTP1, key, cert } = config;
const logger = getLogger('server');

if (!existsSync(key) || !existsSync(cert)) {
    throw new Error('Missing local TLS files. Run pnpm run tls:generate first.');
}

if (!process.env['CLIENT_SECRET']) {
    throw new Error('Set CLIENT_SECRET in the local .env file.');
}

if (!existsSync(config.keycloak.cert)) {
    throw new Error('Missing the Keycloak certificate. Set up Keycloak first.');
}

// Trust our own Keycloak certificate, instead of turning off certificate checks.
setDefaultCACertificates([
    ...getCACertificates('default'),
    readFileSync(config.keycloak.cert, 'utf8'),
]);

// An error stops the server with exit code 1.
if (config.db.populate && canPopulate) {
    await populate();
    logger.warn('Database reloaded from the CSV files');
}

const server = serve(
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

const shutDown = async (signal: NodeJS.Signals) => {
    logger.info(`${signal} received, shutting down`);
    // Running requests may finish, but idle connections must not block the shutdown.
    await Promise.race([
        new Promise<void>((resolve) => {
            server.close(() => resolve());
        }),
        setTimeout(5000),
    ]);
    await disconnectDB();
    logger.info('Server stopped');
    process.exit(0);
};

// docker stop sends SIGTERM, Ctrl+C sends SIGINT.
process.once('SIGTERM', (signal) => void shutDown(signal));
process.once('SIGINT', (signal) => void shutDown(signal));
