// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { Hono } from 'hono';
import { expect, test } from 'vitest';
import { router } from './prometheus-router.mts';
import { trackMetrics } from './prometheus-metrics.mts';

test('groups student requests by route and exports their durations', async () => {
    // given
    const app = new Hono();
    app.use(trackMetrics);
    app.get('/rest/:id', (c) => c.text('Student'));
    app.route('/prometheus', router);

    // when
    await app.request('/rest/12345');
    await app.request('/rest/67890?email=test@example.test');
    await app.request('/unknown/12345');
    const response = await app.request('/prometheus');
    const metrics = await response.text();

    // then
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('text/plain');
    const labels = '{method="GET",path="/rest/:id",status_code="200"}';
    expect(metrics).toContain('http_requests_total' + labels + ' 2');
    expect(metrics).toContain('http_request_duration_seconds_count' + labels + ' 2');
    expect(metrics).toContain('path="unmatched"');
    expect(metrics).not.toContain('path="/rest/12345"');
    expect(metrics).not.toContain('path="/rest/67890');
    expect(metrics).not.toContain('path="/unknown/12345"');
});
