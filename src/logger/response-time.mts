// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { defineMiddleware } from 'hono/factory';
import { getLogger } from './logger.mts';

const logger = getLogger('response');

export const responseTime = defineMiddleware(async (c, next) => {
    const started = performance.now();
    await next();

    const durationMs = performance.now() - started;
    logger.debug({ durationMs, status: c.res.status }, 'Response completed');
});
