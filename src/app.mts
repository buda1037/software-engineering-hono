// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { Hono } from 'hono';
import { compress } from 'hono/compress';
import { config } from './config.mts';
import { requestLogger } from './logger/request-logger.mts';
import { responseTime } from './logger/response-time.mts';

export const app = new Hono();

app.use(compress({ encoding: 'gzip', threshold: 0 }));

if (config.log.level === 'debug') {
    app.use(responseTime, requestLogger);
}

app.get('/', (c) => c.json({ msg: 'Hello World' }));
