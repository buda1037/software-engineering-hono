// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { config } from '../config.mts';
import { pino } from 'pino';
import { resolve } from 'node:path';

const { dir, file, level, pretty } = config.log;
const targets: pino.TransportTargetOptions[] = [
    {
        level,
        target: 'pino/file',
        options: { destination: resolve(dir, file), mkdir: true },
    },
];

if (pretty) {
    targets.push({ level, target: 'pino-pretty', options: { singleLine: true } });
}

const transport = pino.transport({ targets });

const logger = pino(
    {
        level,
        redact: [
            'password',
            'secret',
            'token',
            'access_token',
            'refresh_token',
            'clientSecret',
            'authorization',
            'req.headers.authorization',
            'req.headers.cookie',
        ],
    },
    transport,
);

export const getLogger = (context: string): pino.Logger => logger.child({ context });
