// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { defineMiddleware } from 'hono/factory';
import { getLogger } from './logger.mts';

const logger = getLogger('request');

export const requestLogger = defineMiddleware(async (c, next) => {
    const { method, url } = c.req;
    const { origin, pathname } = new URL(url);

    // Query parameters may contain secrets.
    logger.debug({ method, url: origin + pathname }, 'Incoming request');
    await next();
});
