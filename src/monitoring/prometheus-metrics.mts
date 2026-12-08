// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { Counter, Histogram, Registry, collectDefaultMetrics } from '@prometheus-io/client';
import { defineMiddleware } from 'hono/factory';
import { routePath } from 'hono/route';

export const metricsRegistry = new Registry();
collectDefaultMetrics({ register: metricsRegistry });

const requests = new Counter({
    name: 'http_requests_total',
    help: 'Number of HTTP requests',
    labelNames: ['method', 'path', 'status_code'],
    registers: [metricsRegistry],
});

const duration = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'HTTP request duration in seconds',
    labelNames: ['method', 'path', 'status_code'],
    registers: [metricsRegistry],
});

export const trackMetrics = defineMiddleware(async (c, next) => {
    const start = performance.now();
    await next();

    // Hono gives us the route pattern, for example /rest/:id.
    const route = routePath(c, -1);
    if (route === '/prometheus') {
        return;
    }
    const path = route === '' || route === '*' || route === '/*' ? 'unmatched' : route;
    const labels = { method: c.req.method, path, status_code: c.res.status };
    requests.inc(labels);
    duration.observe(labels, (performance.now() - start) / 1000);
});
