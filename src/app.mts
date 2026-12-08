// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { HTTPException } from 'hono/http-exception';
import { Hono } from 'hono';
import { trackMetrics } from './monitoring/prometheus-metrics.mts';
import { router as prometheusRouter } from './monitoring/prometheus-router.mts';
import { UniqueValueError } from './student/service/errors.mts';
import { ZodError } from 'zod';
import { compress } from 'hono/compress';
import { cors } from 'hono/cors';
import { except } from 'hono/combine';
import { secureHeaders } from 'hono/secure-headers';
import { canPopulate } from './config/dev/db-populate.mts';
import { config } from './config.mts';
import { corsOptions } from './config/cors-options.mts';
import { createProblemDetails } from './problem-details.mts';
import { getLogger } from './logger/logger.mts';
import { requestLogger } from './logger/request-logger.mts';
import { responseTime } from './logger/response-time.mts';
import { router } from './student/router/student-router.mts';
import { router as writeRouter } from './student/router/student-write-router.mts';
import { router as authRouter } from './security/auth-router.mts';
import { router as devRouter } from './config/dev/dev-router.mts';
import { router as healthRouter } from './admin/health-router.mts';

export const app = new Hono();

const logger = getLogger('app');

app.use(trackMetrics);
app.use(secureHeaders({ xFrameOptions: 'SAMEORIGIN', xXssProtection: false }), cors(corsOptions));

// Keep the detail ETag usable in If-Match.
app.use(except('/rest/:id', compress({ encoding: 'gzip', threshold: 0 })));

if (config.log.level === 'debug') {
    app.use(responseTime, requestLogger);
}

app.route('/rest', router);
app.route('/rest', writeRouter);
app.route('/auth', authRouter);
app.route('/health', healthRouter);
app.route('/prometheus', prometheusRouter);

// Development and test only
if (canPopulate) {
    app.route('/dev', devRouter);
}

app.notFound((c) => createProblemDetails(c, 404));

app.onError((error, c) => {
    if (error instanceof HTTPException) {
        if (error.status === 401) {
            // A 401 must say how to log in: with an access token (RFC 6750).
            c.header('WWW-Authenticate', 'Bearer');
        }

        return createProblemDetails(c, error.status);
    }

    if (error instanceof ZodError) {
        return createProblemDetails(c, 422, { errors: error.issues });
    }

    if (error instanceof UniqueValueError) {
        return createProblemDetails(c, 422, { detail: error.message });
    }

    // Internal details only go to the log.
    logger.error({ err: error }, 'Unexpected error');
    return createProblemDetails(c, 500);
});
