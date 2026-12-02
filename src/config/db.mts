// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { config } from '../config.mts';
import { drizzle } from 'drizzle-orm/node-postgres';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { relations } from '../db/relations.mts';
import process from 'node:process';

const envFile = new URL('../../.env', import.meta.url);
if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
}

const { DB_PASSWORD: password } = process.env;
if (!password) {
    throw new Error('Set DB_PASSWORD in the local .env file.');
}

const { host, port, user, database, cert } = config.db;

export const db = drizzle({
    connection: {
        host,
        port,
        user,
        database,
        password,
        ssl: {
            ca: await readFile(cert),
            minVersion: 'TLSv1.3',
        },
        connectionTimeoutMillis: 5000,
    },
    relations,
});

export const disconnectDB = () => db.$client.end();
