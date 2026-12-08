// Copyright (C) 2026 - present The software-engineering-hono authors
// SPDX-License-Identifier: GPL-3.0-or-later

import { Hono } from 'hono';
import { metricsRegistry } from './prometheus-metrics.mts';

export const router = new Hono();

router.get('/', async (c) =>
    c.text(await metricsRegistry.metrics(), 200, { 'Content-Type': metricsRegistry.contentType }),
);
