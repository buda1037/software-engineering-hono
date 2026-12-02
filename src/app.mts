// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { Hono } from 'hono';
import { compress } from 'hono/compress';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { config } from './config.mts';
import { corsOptions } from './config/cors-options.mts';
import { requestLogger } from './logger/request-logger.mts';
import { responseTime } from './logger/response-time.mts';
import { router } from './student/router/student-router.mts';

export const app = new Hono();

app.use(secureHeaders({ xFrameOptions: 'SAMEORIGIN', xXssProtection: false }), cors(corsOptions));

app.use(compress({ encoding: 'gzip', threshold: 0 }));

if (config.log.level === 'debug') {
    app.use(responseTime, requestLogger);
}

app.route('/rest', router);
